'use client';
import { useEffect, useRef, useState } from 'react';
import { usePathname } from 'next/navigation';
import {
  useInstall, promptInstall, initialPath, kakaoExternalUrl,
  countVisit, saveCustomer, customerShouldShow, loadAdmin, saveAdmin, adminShouldShow, todayKo, CUSTOMER_REST_DAYS,
} from '@/lib/install';

const Svg = ({ children }) => <svg viewBox="0 0 24 24" aria-hidden="true">{children}</svg>;
const ICON = {
  share: <><path d="M12 3v12" /><path d="M8 7l4-4 4 4" /><path d="M6 11H5a1 1 0 00-1 1v8a1 1 0 001 1h14a1 1 0 001-1v-8a1 1 0 00-1-1h-1" /></>,
  down: <><path d="M12 4v11" /><path d="M8 11l4 4 4-4" /><path d="M5 20h14" /></>,
  open: <><path d="M14 4h6v6" /><path d="M20 4l-9 9" /><path d="M18 14v5a1 1 0 01-1 1H5a1 1 0 01-1-1V7a1 1 0 011-1h5" /></>,
};

// 화면 아래에 작게 뜨는 "홈 화면에 추가" 안내 카드.
// 관리자 화면(/admin)은 하루에 한 번, 고객 화면은 3번째 방문부터 소극적으로(닫으면 30일 쉼, 두 번 닫으면 끝).
export default function InstallPrompt() {
  const path = usePathname() || '/';
  const isAdmin = path.startsWith('/admin');
  const { env, canPrompt } = useInstall();
  const [ready, setReady] = useState(false);      // 오늘(이번에) 띄울지 결정이 끝났는지
  const [shown, setShown] = useState(false);
  const checked = useRef(false);

  // 서비스 워커 등록(안드로이드 설치 버튼과 홈 화면 앱에 필요). 실패해도 사이트에는 영향 없음.
  useEffect(() => {
    if ('serviceWorker' in navigator && window.isSecureContext) navigator.serviceWorker.register('/sw.js', { scope: '/' }).catch(() => {});
  }, []);

  // 방문 횟수는 고객 화면에서만 셉니다(브라우저를 연 뒤 처음 한 번).
  const custState = useRef(null);
  useEffect(() => { if (!isAdmin && !custState.current) custState.current = countVisit(); }, [isAdmin]);

  // 띄울 모드 결정
  let mode = null;
  if (env && env.mobile && !env.standalone) {
    if (env.inApp) mode = 'inapp';
    else if (env.ios) mode = 'ios';
    // 안드로이드: 설치 신호가 이 화면(관리자/고객)용 설정 파일에서 온 경우에만
    else if (env.android && canPrompt && isAdmin === initialPath.startsWith('/admin')) mode = 'android';
  }

  // 오늘 띄울지(관리자) / 지금 띄울지(고객) 판단 → 한 번만
  useEffect(() => {
    if (!mode || checked.current) return;
    if (isAdmin) {
      if (!adminShouldShow(loadAdmin(), todayKo())) { checked.current = true; return; }
      checked.current = true; setReady(true);
    } else {
      const st = custState.current || countVisit();
      if (!customerShouldShow(st, path)) return;   // 경로가 바뀌면 다시 판단
      checked.current = true; setReady(true);
    }
  }, [mode, isAdmin, path]);

  // 잠깐 뒤에 보여 주기(바로 뜨면 화면 로딩과 겹쳐 거슬림). 관리자는 20초가 지나면 "오늘 보여 줌"으로 치고 접습니다.
  useEffect(() => {
    if (!ready) return;
    const t1 = setTimeout(() => setShown(true), 1500);
    let t2;
    if (isAdmin) t2 = setTimeout(() => { saveAdmin({ day: todayKo() }); setShown(false); setReady(false); }, 21500);
    return () => { clearTimeout(t1); clearTimeout(t2); };
  }, [ready, isAdmin]);

  // 고객이 견적 입력·결제 화면으로 이동하면 접습니다.
  useEffect(() => { if (!isAdmin && shown && !customerShouldShow({ visits: 99, closes: 0, until: 0 }, path)) setShown(false); }, [path, shown, isAdmin]);

  if (!shown || !mode) return null;

  function close() {
    if (isAdmin) saveAdmin({ day: todayKo() });
    else {
      const st = custState.current || countVisit();
      st.closes += 1; st.until = Date.now() + CUSTOMER_REST_DAYS * 24 * 60 * 60 * 1000; saveCustomer(st);
    }
    setShown(false); setReady(false);
  }
  async function install() {
    const r = await promptInstall();
    if (r === 'accepted') {
      if (isAdmin) saveAdmin({ day: todayKo() });
      else { const st = custState.current || countVisit(); st.closes = 99; saveCustomer(st); }
    }
    setShown(false); setReady(false);
  }

  const name = isAdmin ? '관리자 화면' : '442 PRINT';
  let icon = ICON.share; let title; let desc; let action = null;
  if (mode === 'inapp') {
    icon = ICON.open;
    title = '기본 브라우저에서 열어 주세요';
    desc = env.ios
      ? '지금 보시는 앱 안에서는 홈 화면에 추가할 수 없습니다. 메뉴에서 \'Safari로 열기\'를 눌러 주세요.'
      : '지금 보시는 앱 안에서는 홈 화면에 추가할 수 없습니다. 메뉴에서 \'다른 브라우저로 열기\'를 눌러 주세요.';
    if (env.kakao) action = <a className="ipop-btn" href={kakaoExternalUrl(window.location.href)}>브라우저로 열기</a>;
  } else if (mode === 'ios') {
    title = isAdmin ? '관리자 화면을 앱처럼 쓰기' : '홈 화면에 442 PRINT 추가';
    desc = '공유 버튼을 누른 뒤 \'홈 화면에 추가\'를 선택하세요.';
  } else {
    icon = ICON.down;
    title = isAdmin ? '관리자 화면을 앱처럼 쓰기' : '홈 화면에 442 PRINT 추가';
    desc = `버튼 한 번으로 ${name}을(를) 홈 화면에 추가합니다.`;
    action = <button type="button" className="ipop-btn" onClick={install}>설치</button>;
  }

  return (
    <div className="ipop noprint" role="region" aria-label="홈 화면 추가 안내">
      <div className="ipop-ico"><Svg>{icon}</Svg></div>
      <div className="ipop-tx"><b>{title}</b><span>{desc}</span>{action}</div>
      <button type="button" className="ipop-x" aria-label="닫기" onClick={close}>✕</button>
    </div>
  );
}
