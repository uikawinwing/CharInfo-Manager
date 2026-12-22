import type { TabKey } from '../services/characterViewModel';

export const tabIcons: Record<TabKey | 'activity' | 'overview', string> = {
  overview: 'M4 10 12 3l8 7v10H4zM9 20v-7h6v7',
  activity: 'M2 12h5l3-8 4 16 3-8h5',
  profile: 'M12 6Q8 3 2 5v14q6-2 10 1 4-3 10-1V5q-6-2-10 1v14M5 9q2-.5 4 .4M15 9.4q2-.9 4-.4',
  skills: 'M3 3l4 1 12 12-3 3L4 7zM14 20l6-6m-2 4 3 3M14.5 8.5 19 4l2-1-1 4-3.5 3.5M4 14l6 6M8 14l-5 7 7-5',
  holdings:
    'M9 5V3h6v2M5 11V9a7 5 0 0 1 14 0v2M5 11c-1 1-2 4-2 7 0 2 1 3 3 3h12q3 0 3-3 0-5-2-7M5 11h14M8 15h8v6M12 11v2',
  divinity: 'M12 2q1 9 10 10-9 1-10 10-1-9-10-10 9-1 10-10ZM19 2v5m-2.5-2.5h5M5 17v5m-2.5-2.5h5',
};
