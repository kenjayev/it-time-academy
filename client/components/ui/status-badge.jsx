import { Badge } from './badge';
const map = {
  ACTIVE: ['Faol', 'default'],
  INACTIVE: ['Nofaol', 'neutral'],
  ON_LEAVE: ['Ta’tilda', 'warning'],
  DISMISSED: ['Bo‘shatilgan', 'danger'],
  DRAFT: ['Qoralama', 'neutral'],
  OPEN: ['Ochiq', 'info'],
  CALCULATED: ['Hisoblangan', 'warning'],
  APPROVED: ['Tasdiqlangan', 'default'],
  PAID: ['To‘langan', 'default'],
  CLOSED: ['Yopilgan', 'neutral'],
  BONUS: ['Bonus', 'default'],
  PENALTY: ['Jarima', 'danger'],
  NONE: ['Natijasiz', 'neutral'],
  WARNING: ['Ogohlantirish', 'warning'],
  INTERVIEW: ['Suhbat', 'warning'],
  DISMISSAL_WARNING: ['Bo‘shatish ogohlantirishi', 'danger'],
};
export function StatusBadge({ status }) {
  const [label, variant] = map[status] ?? [status, 'neutral'];
  return <Badge variant={variant}>{label}</Badge>;
}
