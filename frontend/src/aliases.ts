// 한글과 영어로 다르게 적는 가수. 한 줄이 한 사람이고 | 로 나눈다. 띄어쓰기·대소문자·기호는 달라도 된다
// 포스터에 두 이름이 같이 적힌 것과 널리 알려진 표기만 넣는다. 확실하지 않으면 넣지 말 것 (다른 가수로 알려 주게 된다)
export const ALIASES = `
혁오|HYUKOH
까치산|KACHISAN
나상현씨밴드|Band Nah
지소쿠리클럽|jisokuryClub
드래곤포니|Dragon Pony
극동아시아타이거즈|Far East Asian Tigers
터치드|TOUCHED
실리카겔|Silica Gel
라쿠나|Lacuna
컨파인드 화이트|Confined White
캔트비블루|can't be blue
오월오일|OWALLOIL
원위|ONEWE
리도어|Redoor
FT아일랜드|에프티아일랜드|FTISLAND
씨엔블루|CNBLUE
루시|LUCY
퓨처피어클럽|FuturePeerClub
초록불꽃소년단|GREENFLAMEBOYS
솔루션스|더 솔루션스|THE SOLUTIONS
카디|KARDI
라이프라디오|LIFERADIO
이디오테잎|IDIOTAPE
엔플라잉|N.Flying
쿠기|COOGIE
레이든|RAIDEN
문수진|MOON SUJIN
하이파이유니콘|Hi-Fi Un!corn
정준일|Jung Joonil
적재|JUKJAE
페퍼톤스|PEPPERTONES
장기하|Chang Kiha
이소라|LEE SORA
리브아워티어스|Leaveourtears
카더가든|Car, the garden
이승윤|LEE SEUNG YOON
러브이즈사이클|love is cycle
거니|g0nny
수민|SUMIN
유라|youra
알레프|ALEPH
바이 바이 배드맨|Bye Bye Badman
홍이삭|ISAAC HONG
하츠웨이브|hrtz.wav
쏜애플|THORNAPPLE
김종현|KIM JONGHYEON
장범준|JANG BEOM JUNE
어반자카파|Urban Zakapa
스키조|SCHIZO
이바다|LEE BADA
디어클라우드|dear cloud
정효빈|Jeong hyo bean
조하|JOHA
엔분의일|ONE OVER N
스킵잭|SKIPJACK
영케이|Young K
데이식스|DAY6
새소년|SE SO NEON
잔나비|JANNABI
십센치|10CM
넬|NELL
검정치마|The Black Skirts
아이유|IU
악뮤|악동뮤지션|AKMU
볼빨간사춘기|BOL4
자우림|Jaurim
국카스텐|Guckkasten
데이브레이크|Daybreak
멜로망스|MeloMance
너드커넥션|Nerd Connection
웨이브투어스|wave to earth
선우정아|Sunwoojunga
백예린|Yerin Baek
크라잉넛|Crying Nut
노브레인|No Brain
글렌체크|Glen Check
아도이|ADOY
에픽하이|Epik High
`.trim().split('\n').map(line => line.split('|'));
