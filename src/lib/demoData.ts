import { Availability, Destination, DestinationVote, Friend } from '@/types';

export interface DemoStore {
  friends: Friend[];
  availabilities: Availability[];
  destinations: Destination[];
  votes: DestinationVote[];
}

export const INITIAL_DEMO_DATA: DemoStore = {
  friends: [
    { id: 'f-1', name: '阿杰', avatar_color: '#059669', created_at: '2026-11-20T08:00:00Z' },
    { id: 'f-2', name: '小敏', avatar_color: '#0284C7', created_at: '2026-11-20T08:05:00Z' },
    { id: 'f-3', name: 'Kevin', avatar_color: '#D97706', created_at: '2026-11-20T08:10:00Z' },
    { id: 'f-4', name: '嘉欣', avatar_color: '#E11D48', created_at: '2026-11-20T08:15:00Z' },
    { id: 'f-5', name: 'Marcus', avatar_color: '#4F46E5', created_at: '2026-11-20T08:20:00Z' },
  ],
  availabilities: [
    // 2026 圣诞长周末 (12/25 - 12/27)
    { id: 'a-1', friend_name: '阿杰', date: '2026-12-25', status: 'available', updated_at: '2026-11-25T10:00:00Z' },
    { id: 'a-2', friend_name: '阿杰', date: '2026-12-26', status: 'available', updated_at: '2026-11-25T10:00:00Z' },
    { id: 'a-3', friend_name: '阿杰', date: '2026-12-27', status: 'available', updated_at: '2026-11-25T10:00:00Z' },
    { id: 'a-4', friend_name: '小敏', date: '2026-12-25', status: 'available', updated_at: '2026-11-25T10:00:00Z' },
    { id: 'a-5', friend_name: '小敏', date: '2026-12-26', status: 'available', updated_at: '2026-11-25T10:00:00Z' },
    { id: 'a-6', friend_name: '小敏', date: '2026-12-27', status: 'available', updated_at: '2026-11-25T10:00:00Z' },
    { id: 'a-7', friend_name: 'Kevin', date: '2026-12-25', status: 'available', updated_at: '2026-11-25T10:00:00Z' },
    { id: 'a-8', friend_name: 'Kevin', date: '2026-12-26', status: 'available', updated_at: '2026-11-25T10:00:00Z' },
    { id: 'a-9', friend_name: 'Kevin', date: '2026-12-27', status: 'maybe', updated_at: '2026-11-25T10:00:00Z' },
    { id: 'a-10', friend_name: '嘉欣', date: '2026-12-25', status: 'available', updated_at: '2026-11-25T10:00:00Z' },
    { id: 'a-11', friend_name: '嘉欣', date: '2026-12-26', status: 'available', updated_at: '2026-11-25T10:00:00Z' },
    { id: 'a-12', friend_name: '嘉欣', date: '2026-12-27', status: 'available', updated_at: '2026-11-25T10:00:00Z' },
    { id: 'a-13', friend_name: 'Marcus', date: '2026-12-25', status: 'maybe', updated_at: '2026-11-25T10:00:00Z' },
    { id: 'a-14', friend_name: 'Marcus', date: '2026-12-26', status: 'unavailable', updated_at: '2026-11-25T10:00:00Z' },

    // 2027 元旦长周末 (1/1 - 1/3)
    { id: 'a-15', friend_name: '阿杰', date: '2027-01-01', status: 'available', updated_at: '2026-11-25T10:00:00Z' },
    { id: 'a-16', friend_name: '阿杰', date: '2027-01-02', status: 'available', updated_at: '2026-11-25T10:00:00Z' },
    { id: 'a-17', friend_name: '阿杰', date: '2027-01-03', status: 'available', updated_at: '2026-11-25T10:00:00Z' },
    { id: 'a-18', friend_name: '小敏', date: '2027-01-01', status: 'available', updated_at: '2026-11-25T10:00:00Z' },
    { id: 'a-19', friend_name: '小敏', date: '2027-01-02', status: 'available', updated_at: '2026-11-25T10:00:00Z' },
    { id: 'a-20', friend_name: 'Marcus', date: '2027-01-01', status: 'available', updated_at: '2026-11-25T10:00:00Z' },
    { id: 'a-21', friend_name: 'Marcus', date: '2027-01-02', status: 'available', updated_at: '2026-11-25T10:00:00Z' },
    { id: 'a-22', friend_name: 'Marcus', date: '2027-01-03', status: 'available', updated_at: '2026-11-25T10:00:00Z' },

    // 2027 大宝森节长周末 (1/22 - 1/24)
    { id: 'a-23', friend_name: '阿杰', date: '2027-01-22', status: 'available', updated_at: '2026-11-25T10:00:00Z' },
    { id: 'a-24', friend_name: '阿杰', date: '2027-01-23', status: 'available', updated_at: '2026-11-25T10:00:00Z' },
    { id: 'a-25', friend_name: '阿杰', date: '2027-01-24', status: 'available', updated_at: '2026-11-25T10:00:00Z' },
    { id: 'a-26', friend_name: '小敏', date: '2027-01-22', status: 'available', updated_at: '2026-11-25T10:00:00Z' },
    { id: 'a-27', friend_name: '小敏', date: '2027-01-23', status: 'available', updated_at: '2026-11-25T10:00:00Z' },
    { id: 'a-28', friend_name: '小敏', date: '2027-01-24', status: 'available', updated_at: '2026-11-25T10:00:00Z' },
    { id: 'a-29', friend_name: 'Kevin', date: '2027-01-22', status: 'available', updated_at: '2026-11-25T10:00:00Z' },
    { id: 'a-30', friend_name: 'Kevin', date: '2027-01-23', status: 'available', updated_at: '2026-11-25T10:00:00Z' },
    { id: 'a-31', friend_name: 'Kevin', date: '2027-01-24', status: 'available', updated_at: '2026-11-25T10:00:00Z' },
    { id: 'a-32', friend_name: '嘉欣', date: '2027-01-22', status: 'available', updated_at: '2026-11-25T10:00:00Z' },
    { id: 'a-33', friend_name: '嘉欣', date: '2027-01-23', status: 'available', updated_at: '2026-11-25T10:00:00Z' },
    { id: 'a-34', friend_name: '嘉欣', date: '2027-01-24', status: 'available', updated_at: '2026-11-25T10:00:00Z' },
    { id: 'a-35', friend_name: 'Marcus', date: '2027-01-22', status: 'available', updated_at: '2026-11-25T10:00:00Z' },
    { id: 'a-36', friend_name: 'Marcus', date: '2027-01-23', status: 'available', updated_at: '2026-11-25T10:00:00Z' },
    { id: 'a-37', friend_name: 'Marcus', date: '2027-01-24', status: 'available', updated_at: '2026-11-25T10:00:00Z' },
  ],
  destinations: [
    {
      id: 'd-1',
      title: '泰国清迈 · 咖啡与夜市放空游',
      suggested_days: 4,
      budget_rm: 1850,
      budget_flight: 650,
      budget_hotel: 500,
      budget_activities: 700,
      recommended_month: '2026年12月 / 2027年1月',
      notes: '年底气候凉爽，AirAsia 从 KL 直飞很方便，可以包车去清莱或拜县。',
      reference_url: 'https://www.tourismthailand.org/Destinations/Provinces/Chiang-Mai/101',
      created_by: '小敏',
      created_at: '2026-11-21T09:00:00Z',
    },
    {
      id: 'd-2',
      title: '沙巴仙本那 · 跳岛浮潜看玻璃海',
      suggested_days: 4,
      budget_rm: 1400,
      budget_flight: 420,
      budget_hotel: 480,
      budget_activities: 500,
      recommended_month: '2027年3月 / 5月',
      notes: '不用请太多年假，凑个 3-4 天长周末就能出发，顺便吃平价海鲜大餐。',
      reference_url: null,
      created_by: '阿杰',
      created_at: '2026-11-22T11:30:00Z',
    },
    {
      id: 'd-3',
      title: '日本福冈 & 由布院 · 温泉拉面之旅',
      suggested_days: 6,
      budget_rm: 4200,
      budget_flight: 1500,
      budget_hotel: 1300,
      budget_activities: 1400,
      recommended_month: '2027年3月（开斋节拼假）',
      notes: '开斋节请 1 天假可以连休 5 天，刚好赶上九州初春早樱和温泉！',
      reference_url: null,
      created_by: '嘉欣',
      created_at: '2026-11-23T14:20:00Z',
    },
  ],
  votes: [
    { id: 'v-1', destination_id: 'd-1', friend_name: '小敏', created_at: '2026-11-21T09:00:00Z' },
    { id: 'v-2', destination_id: 'd-1', friend_name: '阿杰', created_at: '2026-11-21T10:00:00Z' },
    { id: 'v-3', destination_id: 'd-1', friend_name: '嘉欣', created_at: '2026-11-21T12:00:00Z' },
    { id: 'v-4', destination_id: 'd-1', friend_name: 'Kevin', created_at: '2026-11-22T08:00:00Z' },
    { id: 'v-5', destination_id: 'd-2', friend_name: '阿杰', created_at: '2026-11-22T11:30:00Z' },
    { id: 'v-6', destination_id: 'd-2', friend_name: 'Marcus', created_at: '2026-11-22T12:00:00Z' },
    { id: 'v-7', destination_id: 'd-2', friend_name: 'Kevin', created_at: '2026-11-23T09:00:00Z' },
    { id: 'v-8', destination_id: 'd-3', friend_name: '嘉欣', created_at: '2026-11-23T14:20:00Z' },
    { id: 'v-9', destination_id: 'd-3', friend_name: '小敏', created_at: '2026-11-24T08:00:00Z' },
  ],
};
