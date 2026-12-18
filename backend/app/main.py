from fastapi.middleware.cors import CORSMiddleware
from __future__ import annotations
import json, os, re, secrets, base64, hashlib, hmac, time
from datetime import datetime, timedelta, timezone
from pathlib import Path
from typing import Optional
from dotenv import load_dotenv

from fastapi import FastAPI, Depends, HTTPException, UploadFile, File, Header
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import StreamingResponse
from pydantic import BaseModel, EmailStr, Field
from sqlalchemy import create_engine, String, Text, DateTime, ForeignKey, Boolean, Integer
from sqlalchemy.orm import DeclarativeBase, Mapped, mapped_column, relationship, sessionmaker, Session

BASE = Path(__file__).resolve().parents[1]
load_dotenv(BASE / '.env')
DATABASE_URL = os.getenv('DATABASE_URL', f'sqlite:///{BASE / "briefready.db"}')
if DATABASE_URL.startswith('postgres://'):
    DATABASE_URL = DATABASE_URL.replace('postgres://', 'postgresql+psycopg://', 1)
connect_args = {'check_same_thread': False} if DATABASE_URL.startswith('sqlite') else {}
engine = create_engine(DATABASE_URL, pool_pre_ping=True, connect_args=connect_args)
SessionLocal = sessionmaker(bind=engine, autoflush=False, autocommit=False)
JWT_SECRET = os.getenv('JWT_SECRET', 'local-development-only-change-this-secret')
JWT_ALG = 'HS256'
def _b64(data: bytes) -> str:
    return base64.urlsafe_b64encode(data).decode().rstrip('=')
def _unb64(value: str) -> bytes:
    return base64.urlsafe_b64decode(value + '=' * (-len(value) % 4))
def password_hash(password: str) -> str:
    salt=secrets.token_bytes(16); rounds=310000
    digest=hashlib.pbkdf2_hmac('sha256',password.encode(),salt,rounds)
    return f"pbkdf2_sha256${rounds}${_b64(salt)}${_b64(digest)}"
def password_verify(password: str, encoded: str) -> bool:
    try:
        scheme,rounds,salt,digest=encoded.split('$')
        if scheme!='pbkdf2_sha256': return False
        actual=hashlib.pbkdf2_hmac('sha256',password.encode(),_unb64(salt),int(rounds))
        return hmac.compare_digest(_b64(actual),digest)
    except Exception: return False

class Base(DeclarativeBase): pass
class User(Base):
    __tablename__='users'
    id: Mapped[int]=mapped_column(primary_key=True)
    name: Mapped[str]=mapped_column(String(120))
    email: Mapped[str]=mapped_column(String(255), unique=True, index=True)
    password_hash: Mapped[Optional[str]]=mapped_column(String(255), nullable=True)
    google_sub: Mapped[Optional[str]]=mapped_column(String(255), unique=True, nullable=True)
    created_at: Mapped[datetime]=mapped_column(DateTime, default=datetime.utcnow)
class Workspace(Base):
    __tablename__='workspaces'
    id: Mapped[int]=mapped_column(primary_key=True)
    name: Mapped[str]=mapped_column(String(140))
    kind: Mapped[str]=mapped_column(String(20), default='personal')
    owner_id: Mapped[int]=mapped_column(ForeignKey('users.id'))
    created_at: Mapped[datetime]=mapped_column(DateTime, default=datetime.utcnow)
class Membership(Base):
    __tablename__='memberships'
    id: Mapped[int]=mapped_column(primary_key=True)
    workspace_id: Mapped[int]=mapped_column(ForeignKey('workspaces.id'), index=True)
    user_id: Mapped[int]=mapped_column(ForeignKey('users.id'), index=True)
    role: Mapped[str]=mapped_column(String(20), default='member')
class Brief(Base):
    __tablename__='briefs'
    id: Mapped[int]=mapped_column(primary_key=True)
    workspace_id: Mapped[int]=mapped_column(ForeignKey('workspaces.id'), index=True)
    created_by: Mapped[int]=mapped_column(ForeignKey('users.id'))
    title: Mapped[str]=mapped_column(String(220), default='Untitled brief')
    source_text: Mapped[str]=mapped_column(Text, default='')
    content_json: Mapped[str]=mapped_column(Text, default='{}')
    status: Mapped[str]=mapped_column(String(30), default='draft')
    version: Mapped[int]=mapped_column(Integer, default=1)
    created_at: Mapped[datetime]=mapped_column(DateTime, default=datetime.utcnow)
    updated_at: Mapped[datetime]=mapped_column(DateTime, default=datetime.utcnow)
    approved_by: Mapped[Optional[int]]=mapped_column(ForeignKey('users.id'), nullable=True)
    approved_at: Mapped[Optional[datetime]]=mapped_column(DateTime, nullable=True)
class BriefVersion(Base):
    __tablename__='brief_versions'
    id: Mapped[int]=mapped_column(primary_key=True)
    brief_id: Mapped[int]=mapped_column(ForeignKey('briefs.id'), index=True)
    version: Mapped[int]=mapped_column(Integer)
    content_json: Mapped[str]=mapped_column(Text)
    created_by: Mapped[int]=mapped_column(ForeignKey('users.id'))
    created_at: Mapped[datetime]=mapped_column(DateTime, default=datetime.utcnow)
class Comment(Base):
    __tablename__='comments'
    id: Mapped[int]=mapped_column(primary_key=True)
    brief_id: Mapped[int]=mapped_column(ForeignKey('briefs.id'), index=True)
    user_id: Mapped[int]=mapped_column(ForeignKey('users.id'))
    body: Mapped[str]=mapped_column(Text)
    created_at: Mapped[datetime]=mapped_column(DateTime, default=datetime.utcnow)

Base.metadata.create_all(engine)
def db():
    s=SessionLocal()
    try: yield s
    finally: s.close()
def token_for(user: User):
    header=_b64(json.dumps({'alg':'HS256','typ':'JWT'},separators=(',',':')).encode())
    payload=_b64(json.dumps({'sub':str(user.id),'exp':int(time.time())+7*24*60*60},separators=(',',':')).encode())
    signing=f'{header}.{payload}'
    signature=_b64(hmac.new(JWT_SECRET.encode(),signing.encode(),hashlib.sha256).digest())
    return f'{signing}.{signature}'
def current_user(authorization: Optional[str]=Header(default=None), s: Session=Depends(db)):
    if not authorization or not authorization.startswith('Bearer '): raise HTTPException(401,'Sign in to continue')
    try:
        head,payload,sig=authorization[7:].split('.')
        signing=f'{head}.{payload}'
        expected=_b64(hmac.new(JWT_SECRET.encode(),signing.encode(),hashlib.sha256).digest())
        if not hmac.compare_digest(expected,sig): raise ValueError('signature')
        claims=json.loads(_unb64(payload))
        if int(claims.get('exp',0)) < int(time.time()): raise ValueError('expired')
        uid=int(claims['sub'])
    except Exception: raise HTTPException(401,'Session expired. Please sign in again.')
    user=s.get(User,uid)
    if not user: raise HTTPException(401,'Account not found')
    return user
def workspace_access(s:Session, wid:int, user:User):
    membership=s.query(Membership).filter_by(workspace_id=wid,user_id=user.id).first()
    if not membership: raise HTTPException(404,'Workspace not found')
    return membership
def brief_access(s:Session, bid:int, user:User):
    b=s.get(Brief,bid)
    if not b: raise HTTPException(404,'Brief not found')
    workspace_access(s,b.workspace_id,user)
    return b

app = FastAPI(title='BriefReady API', version='1.0.0',
              description='Evidence-grounded project brief workflow')

origins = [
    x.strip()
    for x in os.getenv(
        'FRONTEND_ORIGINS',
        'http://localhost:5173'
    ).split(',')
    if x.strip()
]

app.add_middleware(
    CORSMiddleware,
    allow_origins=origins,
    allow_credentials=True,
    allow_methods=['*'],
    allow_headers=['*']
)
origins=[x.strip() for x in os.getenv('FRONTEND_ORIGINS','http://localhost:5173').split(',') if x.strip()]
app.add_middleware(CORSMiddleware,allow_origins=origins,allow_credentials=True,allow_methods=['*'],allow_headers=['*'])

class RegisterIn(BaseModel): name:str=Field(min_length=2,max_length=120); email:EmailStr; password:str=Field(min_length=8,max_length=128)
class LoginIn(BaseModel): email:EmailStr; password:str
class GoogleIn(BaseModel): credential:str
class WorkspaceIn(BaseModel): name:str=Field(min_length=2,max_length=140); kind:str='team'
class BriefIn(BaseModel): title:str=Field(min_length=1,max_length=220); source_text:str=''; content:dict={}
class CommentIn(BaseModel): body:str=Field(min_length=1,max_length=4000)
class AnalyzeIn(BaseModel): text:str=Field(min_length=20,max_length=60000); sources:list[dict]=[]

@app.get('/health')
def health(): return {'status':'ok','service':'briefready-api','database':'connected'}
@app.post('/auth/register')
def register(data:RegisterIn,s:Session=Depends(db)):
    email=data.email.lower().strip()
    if s.query(User).filter_by(email=email).first(): raise HTTPException(409,'An account with this email already exists')
    u=User(name=data.name.strip(),email=email,password_hash=password_hash(data.password)); s.add(u); s.flush()
    w=Workspace(name=f"{u.name}'s workspace",kind='personal',owner_id=u.id); s.add(w); s.flush(); s.add(Membership(workspace_id=w.id,user_id=u.id,role='owner')); s.commit()
    return {'access_token':token_for(u),'token_type':'bearer','user':{'id':u.id,'name':u.name,'email':u.email}}
@app.post('/auth/login')
def login(data:LoginIn,s:Session=Depends(db)):
    u=s.query(User).filter_by(email=data.email.lower().strip()).first()
    if not u or not u.password_hash or not password_verify(data.password,u.password_hash): raise HTTPException(401,'Email or password is incorrect')
    return {'access_token':token_for(u),'token_type':'bearer','user':{'id':u.id,'name':u.name,'email':u.email}}
@app.post('/auth/google')
def google_login(data:GoogleIn,s:Session=Depends(db)):
    client_id=os.getenv('GOOGLE_CLIENT_ID')
    if not client_id: raise HTTPException(501,'Google Login is not configured yet. Add GOOGLE_CLIENT_ID in backend environment settings.')
    try:
        from google.oauth2 import id_token
        from google.auth.transport import requests
        claims=id_token.verify_oauth2_token(data.credential,requests.Request(),client_id)
        if not claims.get('email_verified'): raise ValueError('Email not verified')
        email=claims['email'].lower(); sub=claims['sub']; name=claims.get('name') or email.split('@')[0]
    except Exception: raise HTTPException(401,'Google credential could not be verified')
    u=s.query(User).filter_by(email=email).first()
    if not u:
        u=User(name=name,email=email,google_sub=sub); s.add(u); s.flush(); w=Workspace(name=f"{name}'s workspace",owner_id=u.id); s.add(w); s.flush(); s.add(Membership(workspace_id=w.id,user_id=u.id,role='owner'))
    elif not u.google_sub: u.google_sub=sub
    s.commit(); return {'access_token':token_for(u),'token_type':'bearer','user':{'id':u.id,'name':u.name,'email':u.email}}
@app.get('/auth/me')
def me(u:User=Depends(current_user)): return {'id':u.id,'name':u.name,'email':u.email}
@app.get('/workspaces')
def workspaces(u:User=Depends(current_user),s:Session=Depends(db)):
    rows=s.query(Membership,Workspace).join(Workspace,Workspace.id==Membership.workspace_id).filter(Membership.user_id==u.id).all()
    return [{'id':w.id,'name':w.name,'kind':w.kind,'role':m.role} for m,w in rows]
@app.post('/workspaces')
def create_workspace(data:WorkspaceIn,u:User=Depends(current_user),s:Session=Depends(db)):
    w=Workspace(name=data.name,kind='team',owner_id=u.id);s.add(w);s.flush();s.add(Membership(workspace_id=w.id,user_id=u.id,role='owner'));s.commit();return {'id':w.id,'name':w.name,'kind':w.kind,'role':'owner'}
@app.get('/workspaces/discover')
def discover_workspaces(u:User=Depends(current_user),s:Session=Depends(db)):
    joined={m.workspace_id for m in s.query(Membership).filter_by(user_id=u.id).all()}
    rows=s.query(Workspace).filter_by(kind='team').order_by(Workspace.name.asc()).all()
    return [{'id':w.id,'name':w.name,'kind':w.kind} for w in rows if w.id not in joined]
@app.post('/workspaces/{wid}/join')
def join_workspace(wid:int,u:User=Depends(current_user),s:Session=Depends(db)):
    w=s.get(Workspace,wid)
    if not w or w.kind!='team': raise HTTPException(404,'Team workspace not found')
    existing=s.query(Membership).filter_by(workspace_id=wid,user_id=u.id).first()
    if existing: return {'id':w.id,'name':w.name,'kind':w.kind,'role':existing.role}
    s.add(Membership(workspace_id=wid,user_id=u.id,role='member'));s.commit();return {'id':w.id,'name':w.name,'kind':w.kind,'role':'member'}
@app.get('/workspaces/{wid}/briefs')
def list_briefs(wid:int,u:User=Depends(current_user),s:Session=Depends(db)):
    workspace_access(s,wid,u); rows=s.query(Brief).filter_by(workspace_id=wid).order_by(Brief.updated_at.desc()).all()
    return [brief_out(b) for b in rows]
def brief_out(b):
    try: content=json.loads(b.content_json)
    except: content={}
    return {'id':b.id,'workspace_id':b.workspace_id,'title':b.title,'source_text':b.source_text,'content':content,'status':b.status,'version':b.version,'approved_by':b.approved_by,'approved_at':b.approved_at.isoformat() if b.approved_at else None,'created_at':b.created_at.isoformat(),'updated_at':b.updated_at.isoformat()}
@app.post('/workspaces/{wid}/briefs')
def create_brief(wid:int,data:BriefIn,u:User=Depends(current_user),s:Session=Depends(db)):
    workspace_access(s,wid,u); b=Brief(workspace_id=wid,created_by=u.id,title=data.title,source_text=data.source_text,content_json=json.dumps(data.content));s.add(b);s.commit();s.refresh(b);s.add(BriefVersion(brief_id=b.id,version=1,content_json=b.content_json,created_by=u.id));s.commit();return brief_out(b)
@app.put('/briefs/{bid}')
def update_brief(bid:int,data:BriefIn,u:User=Depends(current_user),s:Session=Depends(db)):
    b=brief_access(s,bid,u);b.title=data.title;b.source_text=data.source_text;b.content_json=json.dumps(data.content);b.version+=1;b.updated_at=datetime.utcnow();b.status='draft';s.add(BriefVersion(brief_id=b.id,version=b.version,content_json=b.content_json,created_by=u.id));s.commit();return brief_out(b)
@app.post('/briefs/{bid}/status')
def status_brief(bid:int,status:str,u:User=Depends(current_user),s:Session=Depends(db)):
    b=brief_access(s,bid,u)
    if status not in {'in_review','changes_requested','approved'}: raise HTTPException(400,'Unsupported status')
    b.status=status;b.updated_at=datetime.utcnow()
    if status=='approved': b.approved_by=u.id;b.approved_at=datetime.utcnow()
    s.commit();return brief_out(b)
@app.get('/briefs/{bid}/versions')
def versions(bid:int,u:User=Depends(current_user),s:Session=Depends(db)):
    brief_access(s,bid,u);return [{'version':v.version,'created_at':v.created_at.isoformat()} for v in s.query(BriefVersion).filter_by(brief_id=bid).order_by(BriefVersion.version.desc()).all()]
@app.get('/briefs/{bid}/comments')
def comments(bid:int,u:User=Depends(current_user),s:Session=Depends(db)):
    brief_access(s,bid,u);rows=s.query(Comment).filter_by(brief_id=bid).order_by(Comment.created_at.asc()).all()
    return [{'id':c.id,'user_id':c.user_id,'body':c.body,'created_at':c.created_at.isoformat()} for c in rows]
@app.post('/briefs/{bid}/comments')
def add_comment(bid:int,data:CommentIn,u:User=Depends(current_user),s:Session=Depends(db)):
    brief_access(s,bid,u);c=Comment(brief_id=bid,user_id=u.id,body=data.body);s.add(c);s.commit();return {'id':c.id,'body':c.body,'user_id':u.id,'created_at':c.created_at.isoformat()}

@app.post('/documents/extract')
async def extract_document(file:UploadFile=File(...),u:User=Depends(current_user)):
    name=(file.filename or '').lower(); raw=await file.read(); limit=int(os.getenv('MAX_UPLOAD_MB','15'))*1024*1024
    if len(raw)>limit: raise HTTPException(413,'File exceeds the configured upload limit')
    try:
        if name.endswith('.pdf'):
            from pypdf import PdfReader
            import io
            reader=PdfReader(io.BytesIO(raw)); text='\n'.join(f'[Page {i+1}] {p.extract_text() or ""}' for i,p in enumerate(reader.pages))
        elif name.endswith('.docx'):
            from docx import Document
            import io
            doc=Document(io.BytesIO(raw)); text='\n'.join(p.text for p in doc.paragraphs if p.text.strip())
        else: raise HTTPException(415,'Only PDF and DOCX files are supported')
    except HTTPException: raise
    except Exception: raise HTTPException(422,'Could not read this document. Check that it is not password-protected or damaged.')
    if not text.strip(): raise HTTPException(422,'No selectable text found. Scanned PDFs need OCR before analysis.')
    return {'filename':file.filename,'text':text[:60000],'characters':len(text)}

@app.post('/ai/analyze')
def analyze(data:AnalyzeIn,u:User=Depends(current_user)):
    api_key=os.getenv('GEMINI_API_KEY')
    if not api_key: raise HTTPException(503,'Gemini is not configured. Add GEMINI_API_KEY in backend environment variables.')
    prompt='''You are BriefReady, an evidence-grounded project brief analyst. Extract only facts supported by the source. Return ONLY valid JSON with keys: project, objective, audience, scope, timing, constraints, tone, channels, deliverables (array of strings), evidence (array of {field, quote}), missing (array of strings), ambiguities (array of {field, quote, reason}), conflicts (array of {field, quotes, explanation}), questions (array of {priority, question, reason}). Every evidence quote must be an exact contiguous substring of the supplied source. Never invent details. If absent, use empty string and list it in missing. Distinguish explicit facts from inferences.'''
    try:
        from google import genai
        client=genai.Client(api_key=api_key)
        response=client.models.generate_content(model=os.getenv('GEMINI_MODEL','gemini-2.5-flash'),contents=prompt+'\n\nSOURCE:\n'+data.text)
        raw=response.text or ''; raw=re.sub(r'^```(?:json)?\s*|\s*```$','',raw.strip(),flags=re.I)
        result=json.loads(raw)
    except Exception as e: raise HTTPException(502,'Gemini analysis failed. Check the API key, model access, and try again.')
    source=data.text
    valid=[]; rejected=[]
    for item in result.get('evidence',[]):
        q=item.get('quote','')
        if q and q in source:
            pos=source.find(q)
            before=source[:pos]
            markers=list(re.finditer(r'--- SOURCE: (.+?) ---',before))
            item['source']=markers[-1].group(1).strip() if markers else 'Pasted request'
            pages=list(re.finditer(r'\[Page (\d+)\]',before))
            item['page']=int(pages[-1].group(1)) if pages and (not markers or pages[-1].start()>markers[-1].start()) else None
            valid.append(item)
        else: rejected.append({'field':item.get('field','Unknown'),'reason':'The generated quote did not exactly match the source and was excluded.'})
    result['evidence']=valid
    result['rejected_evidence']=rejected
    result['evidence_coverage']=round(len(valid)/max(1,len(result.get('evidence',[]))+len(rejected))*100)
    result['human_confirmation_required']=True
    return result

@app.get('/briefs/{bid}/export.pdf')
def export_pdf(bid:int,u:User=Depends(current_user),s:Session=Depends(db)):
    b=brief_access(s,bid,u)
    if b.status!='approved': raise HTTPException(409,'Only approved briefs can be exported as PDF')
    try:
        from reportlab.lib.pagesizes import A4
        from reportlab.platypus import SimpleDocTemplate,Paragraph,Spacer,KeepTogether
        from reportlab.lib.styles import getSampleStyleSheet,ParagraphStyle
        from reportlab.lib import colors
        from reportlab.lib.units import mm
        import io
        data=json.loads(b.content_json); workspace=s.get(Workspace,b.workspace_id); approver=s.get(User,b.approved_by) if b.approved_by else None; buf=io.BytesIO(); doc=SimpleDocTemplate(buf,pagesize=A4,rightMargin=20*mm,leftMargin=20*mm,topMargin=24*mm,bottomMargin=20*mm)
        styles=getSampleStyleSheet(); styles.add(ParagraphStyle(name='Brand',parent=styles['Title'],textColor=colors.HexColor('#5b4bdb'),fontSize=22,spaceAfter=5)); story=[Paragraph('BRIEFREADY',styles['Brand']),Paragraph(b.title,styles['Heading1']),Paragraph(f"Workspace: {(workspace.name if workspace else 'BriefReady')} · Status: APPROVED · Version {b.version}",styles['Normal']),Paragraph(f"Approved by: {(approver.name if approver else 'Workspace reviewer')} · {b.approved_at.strftime('%d %b %Y, %H:%M UTC') if b.approved_at else 'Approval recorded'}",styles['Normal']),Spacer(1,14)]
        fields=[('Objective','objective'),('Audience','audience'),('Scope','scope'),('Timing','timing'),('Constraints','constraints'),('Tone','tone'),('Channels','channels')]
        for label,key in fields:
            val=data.get(key,'')
            if val: story += [Paragraph(label,styles['Heading3']),Paragraph(str(val).replace('&','&amp;').replace('<','&lt;'),styles['BodyText']),Spacer(1,7)]
        story += [Paragraph('Evidence references',styles['Heading2'])]
        for ev in data.get('evidence',[]): story.append(Paragraph(f"<b>{ev.get('field','')}</b>: “{str(ev.get('quote','')).replace('&','&amp;').replace('<','&lt;')}”",styles['BodyText']))
        def page_chrome(canvas, document):
            canvas.saveState(); canvas.setStrokeColor(colors.HexColor('#ded9ef')); canvas.line(20*mm, A4[1]-16*mm, A4[0]-20*mm, A4[1]-16*mm); canvas.setFont('Helvetica',8); canvas.setFillColor(colors.HexColor('#77718e')); canvas.drawString(20*mm,10*mm,'THE TOPPERS · BRIEFREADY'); canvas.drawRightString(A4[0]-20*mm,10*mm,f'Page {document.page}'); canvas.restoreState()
        doc.build(story,onFirstPage=page_chrome,onLaterPages=page_chrome);buf.seek(0);return StreamingResponse(buf,media_type='application/pdf',headers={'Content-Disposition':f'attachment; filename="briefready-{bid}.pdf"'})
    except HTTPException: raise
    except Exception: raise HTTPException(500,'PDF export failed')
