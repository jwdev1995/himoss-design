#!/usr/bin/env python3
"""src/*.html(서브 본문)과 src/home/(메인)을 시안별 폴더 a/ b/ c/ 로 조립한다.
메인 = src/home/hero-{시안}.html + src/home/body.html, 서브 페이지는 세 시안이 같은 본문을 쓴다.
시안별 차이는 assets/theme-{시안}.css, assets/motion-{시안}.js 에 있다.
사용: python3 build.py
각 조각 첫 줄: <!-- title: 페이지 제목 | nav: about|shop|class|stories|contact|home -->
"""
import pathlib, re

ROOT = pathlib.Path(__file__).parent
O = "https://himoss.co.kr"

NAV = [("about", "About", "about.html"), ("shop", "Shop", "shop.html"), ("class", "Class", "class.html"),
       ("stories", "Stories", "stories.html"), ("contact", "Contact", "contact.html")]

HEAD = """<!DOCTYPE html>
<html lang="ko">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<meta name="robots" content="noindex, nofollow">
<title>{title} — 하이모스 Hi, Moss ({label})</title>
<meta name="description" content="이끼와 테라리움으로 일상에 작은 자연을 더하는 하이모스. DIY 키트, 이끼·식물, 기업/단체 클래스, 세종 오프라인 공방.">
<link rel="preconnect" href="https://fonts.googleapis.com">
<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
{fonts}
<link href="../assets/site.css" rel="stylesheet">{theme_css}
</head>
<body class="{body}">
<a class="skip" href="#main">본문 바로가기</a>

<svg width="0" height="0" style="position:absolute" aria-hidden="true">
  <symbol id="arr" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"><path d="M2 8h12M9 3l5 5-5 5"/></symbol>
  <symbol id="leaf" viewBox="0 0 26 26" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"><path d="M4 22C4 11 10 4 22 4c0 12-7 18-18 18Z"/><path d="M4 22 15 11"/></symbol>
  <symbol id="bag" viewBox="0 0 18 18" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><path d="M3 6h12l-1 10H4L3 6Z"/><path d="M6 6V5a3 3 0 0 1 6 0v1"/></symbol>
  <symbol id="down" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"><path d="M8 2v9M4 7l4 4 4-4M3 14h10"/></symbol>
</svg>

<header class="hd" id="hd">
  <a class="logo" href="index.html" aria-label="하이모스 홈"><svg><use href="#leaf"/></svg><span>Hi, <i>Moss</i></span></a>
  <nav class="gnb" aria-label="주메뉴">
{gnb}
  </nav>
  <div class="util">
    <a class="txt" href="{o}/member.php?goPage=Login">로그인</a>
    <a class="txt" href="{o}/member.php?goPage=Agree">회원가입</a>
    <a class="pill" href="contact.html" aria-label="클래스 문의"><svg width="14" height="14"><use href="#leaf"/></svg><span>클래스 문의</span></a>
    <button class="burger" id="burger" aria-label="메뉴 열기" aria-expanded="false" aria-controls="mnav"><span></span><span></span></button>
  </div>
</header>

<div class="mnav" id="mnav" aria-hidden="true">
  <nav aria-label="모바일 메뉴">
    <a class="big" href="about.html">About<small>하이모스</small></a>
    <a class="big" href="shop.html">Shop<small>키트 · 이끼 · 도구</small></a>
    <a class="big" href="class.html">Class<small>기업/단체 · 공방</small></a>
    <a class="big" href="stories.html">Stories<small>스토리 · 리뷰</small></a>
    <a class="big" href="contact.html">Contact<small>문의하기</small></a>
  </nav>
  <div class="sub">
    <a href="{o}/member.php?goPage=Login">로그인</a>
    <a href="{o}/member.php?goPage=Agree">회원가입</a>
    <a href="https://www.instagram.com/hi_moss_gallery/">Instagram</a>
    <a href="https://www.youtube.com/channel/UCE5pEJ5-0zAh6eAHQtpkeTA">YouTube</a>
  </div>
</div>

<main id="main">
"""

FOOT = """</main>

<footer class="ft" id="contact">
  <div class="wrap">
    <div class="cta-big">
      <div class="rv">
        <h2>일상에 <em class="k">작은 자연</em>을<br>들이고 싶다면.</h2>
        <div style="display:flex;gap:12px;flex-wrap:wrap;margin-top:32px">
          <a class="btn lime" href="contact.html">문의하기 <svg><use href="#arr"/></svg></a>
          <a class="btn line" href="studio.html">공방 예약</a>
        </div>
      </div>
      <ul class="contact-list rv" style="--d:.12s">
        <li><span>Tel</span><a href="tel:070-7954-7077">070-7954-7077</a></li>
        <li><span>E-mail</span><a href="mailto:himoss@naver.com">himoss@naver.com</a></li>
        <li><span>Studio</span><em style="font-style:normal;text-align:right">세종특별자치시 한누리대로 2143, 401호</em></li>
      </ul>
    </div>

    <div class="ft-nav">
      <div>
        <a class="logo" href="index.html"><svg><use href="#leaf"/></svg><span>Hi, <i>Moss</i></span></a>
        <p class="biz">상호 : 하이모스 · 대표 : 유태욱<br>사업자등록번호 : 660-17-01304<br>통신판매번호 : 제 2022-세종-0201 호</p>
        <div class="sns">
          <a href="https://www.instagram.com/hi_moss_gallery/" target="_blank" rel="noopener">Instagram</a>
          <a href="https://www.youtube.com/channel/UCE5pEJ5-0zAh6eAHQtpkeTA" target="_blank" rel="noopener">YouTube</a>
        </div>
      </div>
      <div><h4>Shop</h4><ul>
        <li><a href="shop.html?cat=1">DIY 원예키트/화병</a></li>
        <li><a href="shop.html?cat=2">이끼/식물</a></li>
        <li><a href="shop.html?cat=3">미니어처/도구</a></li>
        <li><a href="shop.html?cat=4">기업전용</a></li></ul></div>
      <div><h4>Class</h4><ul>
        <li><a href="class.html">기업/단체 강의</a></li>
        <li><a href="studio.html">오프라인 공방</a></li></ul></div>
      <div><h4>Community</h4><ul>
        <li><a href="stories.html">Hi, Moss 스토리</a></li>
        <li><a href="review.html">리뷰</a></li>
        <li><a href="notice.html">알림/안내사항</a></li>
        <li><a href="gallery.html">사진/영상</a></li></ul></div>
      <div><h4>About</h4><ul>
        <li><a href="about.html">하이모스</a></li>
        <li><a href="contact.html">문의하기</a></li></ul></div>
    </div>

    <div class="ft-btm">
      <span>Copyright © 하이모스. All Rights Reserved.</span>
      <nav aria-label="정책">
        <a href="{o}/member/terms.php">이용약관</a>
        <a href="{o}/member/privacy.php">개인정보처리방침</a>
        <a href="{o}/sub/pop_email.html">이메일무단수집거부</a>
      </nav>
    </div>
  </div>
  <div class="wordmark" aria-hidden="true">Hi, <i>Moss</i></div>
</footer>

<script src="../assets/site.js"></script>{theme_js}
</body>
</html>
"""


NANUM = '<link href="https://cdn.jsdelivr.net/gh/innks/NanumSquareRound@master/nanumsquareround.min.css" rel="stylesheet">'
GF = '<link href="https://fonts.googleapis.com/css2?{q}&display=swap" rel="stylesheet">'

# 시안별 설정: 폴더 이름 = 키
CONCEPTS = {
    "a": dict(label="A안 · 유리병 속 작은 숲",
              fonts=GF.format(q="family=Fraunces:ital,opsz,wght,SOFT@0,9..144,300..600,100;1,9..144,300..600,100&family=Gowun+Dodum") + "\n" + NANUM),
    "b": dict(label="B안 · 유리병 속으로",
              fonts=GF.format(q="family=Outfit:wght@200..600") + "\n"
              + '<link href="https://cdn.jsdelivr.net/gh/orioncactus/pretendard@v1.3.9/dist/web/variable/pretendardvariable-dynamic-subset.min.css" rel="stylesheet">',
              css="theme-b.css", js="motion-b.js"),
    "c": dict(label="C안 · 밤의 테라리움",
              fonts=GF.format(q="family=Instrument+Serif:ital@0;1") + "\n"
              + '<link href="https://cdn.jsdelivr.net/gh/sun-typeface/SUIT@2/fonts/variable/woff2/SUIT-Variable.css" rel="stylesheet">',
              css="theme-c.css", js="motion-c.js"),
}


def page(key, cfg, name, title, nav, content):
    cur = ' aria-current="page"'
    gnb = "\n".join(f'    <a href="{href}"{cur if k == nav else ""}>{label}</a>' for k, label, href in NAV)
    body = ("home" if nav == "home" else "sub") + " theme-" + key
    css = f'\n<link href="../assets/{cfg["css"]}" rel="stylesheet">' if cfg.get("css") else ""
    js = f'\n<script src="../assets/{cfg["js"]}"></script>' if cfg.get("js") else ""
    html = (HEAD.format(title=title, body=body, gnb=gnb, o=O, fonts=cfg["fonts"], theme_css=css, label=cfg["label"])
            + content + FOOT.format(o=O, theme_js=js))
    out = ROOT / key
    out.mkdir(exist_ok=True)
    (out / name).write_text(html, encoding="utf-8")


def build():
    subs = []
    for src in sorted((ROOT / "src").glob("*.html")):
        raw = src.read_text(encoding="utf-8")
        m = re.match(r"<!--\s*title:\s*(.*?)\s*\|\s*nav:\s*(\w+)\s*-->\n", raw)
        if not m:
            raise SystemExit(f"{src.name}: 첫 줄에 title/nav 주석이 없습니다")
        subs.append((src.name, m.group(1), m.group(2), raw[m.end():]))
    home_body = (ROOT / "src/home/body.html").read_text(encoding="utf-8")
    for key, cfg in CONCEPTS.items():
        hero = (ROOT / f"src/home/hero-{key}.html").read_text(encoding="utf-8")
        page(key, cfg, "index.html", "당신의 일상에 자연을 더하다", "home", hero + home_body)
        for name, title, nav, content in subs:
            page(key, cfg, name, title, nav, content)
        print("built", key, 1 + len(subs), "pages")


if __name__ == "__main__":
    build()
