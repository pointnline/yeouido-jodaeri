// 고객 (clients 테이블)
export interface Client {
  id: string;
  user_id: string;
  name: string;
  company: string;
  dept: string;
  title: string;
  phone: string;
  email: string;
  work_phone: string;
  address: string;
  card_date: string;
  food: string;
  memo: string;
  cycle_days: number | null;
  active: boolean;
  source: string;
  created_at: string;
}

// 약속 (meals 테이블)
export type MealSlot = 'lunch' | 'dinner' | 'golf';
export type MealStatus = 'planned' | 'done' | 'cancelled';

export interface Meal {
  id: string;
  user_id: string;
  client_ids: string[];
  date: string;
  slot: MealSlot;
  time: string;
  place: string;
  title: string;
  memo: string;
  status: MealStatus;
  gcal_uid: string;
  source: string;
  created_at: string;
}

// 설정 (settings 테이블)
export interface SlotConfig {
  startHour: number;
  endHour: number;
  defaultTime: string;
  durationMin: number;
}

export interface Settings {
  id: string;
  user_id: string;
  ics_url: string;
  default_cycle_days: number;
  slot_config: {
    lunch: SlotConfig;
    dinner: SlotConfig;
    golf: SlotConfig;
  };
}

// 캘린더 이벤트 (ICS 파싱 결과)
export interface CalendarEvent {
  date: string;
  time: string;
  endTime: string;
  summary: string;
  location: string;
  slot: MealSlot | 'other';
  uid: string;
}

// 리멤버 가져오기 미리보기
export interface ImportPreview {
  newCount: number;
  fillCount: number;
  sameCount: number;
  items: Partial<Client>[];
}

// 슬롯 기본 설정
export const DEFAULT_SLOT_CONFIG = {
  lunch: { startHour: 11, endHour: 15, defaultTime: '12:00', durationMin: 90 },
  dinner: { startHour: 17, endHour: 22, defaultTime: '18:30', durationMin: 120 },
  golf: { startHour: 4, endHour: 11, defaultTime: '07:00', durationMin: 240 },
};
