import type { Timetable } from './timetable';

/** 사진 인식 결과. 틀릴 수 있어서 저장하기 전에 사람이 확인한다. 제목을 못 읽으면 빈 문자열 */
export interface ParsedPhoto {
  data: Timetable;
  /** 다시 확인할 공연 id */
  uncertain: string[];
  /** 빠졌거나 알아 둘 것 */
  problems: string[];
}
