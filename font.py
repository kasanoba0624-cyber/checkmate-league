# Jua 글꼴 조각을 합쳐 게임에 쓰는 글자만 남긴다
import glob,re,io,sys
from fontTools.ttLib import TTFont
from fontTools import subset
from fontTools.merge import Merger
chars=set()
for f in glob.glob('client/*.js')+glob.glob('shared/*.js')+['client/index.html']: chars|=set(open(f,encoding='utf8').read())
chars|=set(chr(c) for c in range(32,127))
# 닉네임에 흔히 쓰이는 글자
common='가각간갈감강개거건검게겨격결경계고곡공과관광교구국군굴궁권귀그극근금기긴길김나난날남내너네노녹논눈늘니다단달담당대더도독동두둥드들등디따떡라락란람랑래러레력로록론료루류르름리린림마막만말맛망매맥먹멋메명모목몽무묵문물미민밀바박반발밤방배백번범별병보복봄봉부북불붕비빈빛빵뽀사산살삼상새색샘생서석선설성세소속손솔송수순술숲쉬슈스슬승시신실심싱쌍아악안알암앙애야약양어언얼엄여역연열염영예오옥온올옹와왕외요용우운울움웅원월위유육율은을음의이인일임자작잔잠장재저전점정제조종좋주준줄중쥐즈지진질집차찬참창채처천철청초총최추춘충치칠카코콩쿠크키킹타탄태토통투트티파판팔팬펭평포폭표푸풀품프피하학한할함항해행향허헌혁현형혜호홍화환황회효후훈휘흑흥희히힘'
chars|=set(common)
import os,tempfile
tmp=tempfile.mkdtemp();parts=[]
for f in sorted(glob.glob('node_modules/@fontsource/jua/files/*.woff2')):
    t=TTFont(f);cm=t.getBestCmap()
    if not (set(map(ord,chars))&set(cm)): continue
    opt=subset.Options();opt.layout_features=[];opt.name_IDs=[1,2];s=subset.Subsetter(opt);s.populate(unicodes=[c for c in map(ord,chars) if c in cm]);s.subset(t)
    for tb in ['GSUB','GPOS','GDEF','DSIG','vhea','vmtx','VORG']: 
        if tb in t: del t[tb]
    t.flavor=None;p=os.path.join(tmp,f'{len(parts):03d}.ttf');t.save(p);parts.append(p)
m=Merger().merge(parts);m.flavor='woff2';m.save('client/jua.woff2');print(len(parts),os.path.getsize('client/jua.woff2'),len(m.getBestCmap()))
