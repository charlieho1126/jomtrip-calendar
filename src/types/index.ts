export type AvailabilityStatus = 'available' | 'maybe' | 'unavailable';

export interface Friend {
  id: string;
  name: string;
  avatar_color: string;
  created_at: string;
}

export interface Availability {
  id: string;
  friend_name: string;
  date: string; // YYYY-MM-DD
  status: AvailabilityStatus;
  updated_at: string;
}

export interface DestinationDateSlot {
  id: string;
  start_date: string; // YYYY-MM-DD
  end_date: string; // YYYY-MM-DD
}

export interface Destination {
  id: string;
  title: string;
  suggested_days: number;
  budget_rm: number;
  budget_flight: number | null;
  budget_hotel: number | null;
  budget_activities: number | null;
  recommended_month: string | null;
  start_date: string | null; // YYYY-MM-DD (legacy / first slot)
  end_date: string | null; // YYYY-MM-DD (legacy / first slot)
  date_slots?: DestinationDateSlot[] | null;
  notes: string | null;
  reference_url: string | null;
  created_by: string;
  created_at: string;
}

export interface DestinationVote {
  id: string;
  destination_id: string;
  friend_name: string;
  created_at: string;
}

export interface ActivityJoin {
  id: string;
  destination_id: string;
  date: string; // YYYY-MM-DD
  friend_name: string;
  created_at: string;
}

export interface DestinationWithVotes extends Destination {
  voters: string[];
  voteCount: number;
  slots: DestinationDateSlot[];
}

export interface PublicHoliday {
  date: string; // YYYY-MM-DD
  nameZh: string;
  nameEn: string;
  shortLabel: string;
  scope: 'national' | 'regional';
  note?: string;
}

export interface DateRangeSummary {
  startDate: string; // YYYY-MM-DD
  endDate: string; // YYYY-MM-DD
  days: number;
  minAvailable: number;
  maxAvailable: number;
  avgAvailable: number;
  hasPublicHoliday: boolean;
}
