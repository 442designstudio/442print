export const metadata = { title: '홈 화면에 추가하기 · 442 PRINT', description: '442 PRINT를 휴대폰 홈 화면에 추가해 앱처럼 바로 여는 방법' };

// 고객용 안내: 홈 화면에 추가하는 법 (기기별)
export default function InstallHelp() {
  return (
    <section className="page">
      <h1>홈 화면에 추가하기</h1>
      <p className="sub">442 PRINT를 휴대폰 홈 화면에 올려 두면 앱처럼 바로 열 수 있습니다. 앱 스토어 설치가 아니고 무료이며, 언제든 지울 수 있습니다.</p>

      <div className="box" style={{ marginTop: 0 }}>
        <b>아이폰 (Safari)</b>
        <ol style={{ margin: '8px 0 0', paddingLeft: 20 }}>
          <li>화면 아래(또는 위)의 <b>공유 버튼</b>(네모에 위쪽 화살표)을 누릅니다.</li>
          <li><b>홈 화면에 추가</b>를 고릅니다. 목록 아래쪽에 있으니 밀어서 찾아 주세요.</li>
          <li>오른쪽 위 <b>추가</b>를 누르면 끝입니다.</li>
        </ol>
      </div>

      <div className="box">
        <b>안드로이드 (Chrome, 삼성 인터넷)</b>
        <ol style={{ margin: '8px 0 0', paddingLeft: 20 }}>
          <li>오른쪽 위 <b>메뉴(⋮)</b>를 누릅니다. 삼성 인터넷은 아래쪽 메뉴(≡)입니다.</li>
          <li><b>홈 화면에 추가</b> 또는 <b>앱 설치</b>를 고릅니다.</li>
          <li>안내 창에서 <b>설치</b>(또는 추가)를 누르면 끝입니다.</li>
        </ol>
      </div>

      <div className="box">
        <b>카카오톡·인스타그램·네이버 앱 안에서 열었다면</b>
        <p style={{ margin: '8px 0 0' }}>앱 안에서 열린 화면에서는 홈 화면에 추가할 수 없습니다. 메뉴에서 <b>Safari로 열기</b>(아이폰) 또는 <b>다른 브라우저로 열기</b>(안드로이드)를 누른 뒤 위 순서를 따라 주세요.</p>
      </div>

      <div className="box">
        <b>컴퓨터</b>
        <p style={{ margin: '8px 0 0' }}>따로 추가하지 않고 주소창에 즐겨찾기를 해 두시면 됩니다. Chrome·Edge는 주소창 오른쪽의 설치 아이콘으로 앱처럼 열 수도 있습니다.</p>
      </div>
    </section>
  );
}
