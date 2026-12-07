import fs from 'fs';
import path from 'path';

// public/works/<이름>.jpg(또는 jpeg, png, webp) 사진이 있으면 주소를 돌려주고, 없으면 undefined 를 돌려줍니다.
// (빌드할 때 한 번만 확인하므로 사이트 속도에는 영향이 없습니다.)
export function workImg(name) {
  const e = ['jpg', 'jpeg', 'png', 'webp'].find((x) => fs.existsSync(path.join(process.cwd(), 'public', 'works', `${name}.${x}`)));
  return e ? `/works/${name}.${e}` : undefined;
}
