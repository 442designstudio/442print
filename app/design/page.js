import Link from 'next/link';
import { workImg } from '@/lib/works';

const prices = [
  ['명함 디자인', '20,000원부터', '앞·뒷면 시안 2종 제공'],
  ['로고 제작', '150,000원부터', '시안 3종, 파일 원본 제공'],
  ['전단·포스터 디자인', '50,000원부터', '한 장 기준'],
  ['스티커 디자인', '30,000원부터', '모양 재단선 포함'],
  ['책자 편집', '쪽당 5,000원부터', '글·사진을 주시면 편집합니다'],
  ['패키지 디자인', '별도 견적', '박스 모양에 따라 달라집니다'],
];

export const metadata = { title: '디자인 의뢰 · 인쇄샵' };

export default function Design() {
  return (
    <section className="page">
      {workImg('design') && <img className="banner" src={workImg('design')} alt="디자이너의 작업 책상" />}
      <h1>디자인이 없어도 괜찮습니다</h1>
      <p className="sub">로고나 시안이 없으셔도 걱정하지 마세요. 브랜딩과 아트 디렉션을 하는 442 Design Studio의 디자이너가 직접 만들어 드립니다.</p>

      <h2>진행 순서</h2>
      <ol className="steps">
        <li><b>1. 의뢰하기</b><br />원하시는 분위기와 넣을 문구를 알려 주세요. 참고 이미지가 있으면 더 좋습니다.</li>
        <li><b>2. 시안 확인</b><br />영업일 기준 1~2일 안에 시안을 보내 드립니다.</li>
        <li><b>3. 수정</b><br />수정은 2회까지 무료입니다. 그 이후는 수정 1회당 5,000원부터입니다.</li>
        <li><b>4. 확정 후 인쇄</b><br />마음에 드는 시안이 확정되면 바로 인쇄에 들어갑니다.</li>
      </ol>

      <h2>디자인 비용 안내</h2>
      <div className="scroll"><table>
        <thead><tr><th>종류</th><th>비용</th><th>포함 내용</th></tr></thead>
        <tbody>{prices.map(([a, b, c]) => <tr key={a}><td>{a}</td><td><b>{b}</b></td><td>{c}</td></tr>)}</tbody>
      </table></div>
      <div className="box">위 금액은 <b>기본 안내 금액</b>이며 부가세 별도입니다. 작업 난이도에 따라 달라질 수 있고, 시작 전에 정확한 금액을 먼저 안내해 드립니다.</div>

      <div className="cta">
        <Link className="btn acc" href="/custom">디자인 의뢰하기</Link>
        <Link className="btn" href="/">품목 둘러보기</Link>
      </div>
    </section>
  );
}
