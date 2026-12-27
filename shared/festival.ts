/** KOPIS 에 등록된 대중음악 축제 (시간표는 없고 날짜와 장소만 있다) */
export interface Festival { id: string; title: string; from: string; to: string; venue: string | null }
/** 이용 조건이라 이 정보를 보여 주는 화면에 꼭 적는다 */
export const FESTIVAL_SOURCE = '공연 정보 출처: (재)예술경영지원센터 공연예술통합전산망(www.kopis.or.kr)';
