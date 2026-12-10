import { ASNEmployee } from '../types';

export function getASNByNo(database: ASNEmployee[], no: number): ASNEmployee {
  return database.find((a) => a.no === no) || database[0];
}

export function formatRp(num: number): string {
  return new Intl.NumberFormat('id-ID', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(num);
}

export function formatRpInt(num: number): string {
  return new Intl.NumberFormat('id-ID', {
    minimumFractionDigits: 0,
    maximumFractionDigits: 0,
  }).format(num);
}

export function formatPdfDate(isoStr: string): string {
  if (!isoStr) return '-';
  const months = [
    'January',
    'February',
    'March',
    'April',
    'May',
    'June',
    'July',
    'August',
    'September',
    'October',
    'November',
    'December',
  ];
  const parts = isoStr.split('-');
  if (parts.length === 3) {
    const year = parts[0];
    const monthIdx = Math.max(0, Math.min(11, parseInt(parts[1], 10) - 1));
    const day = parts[2].padStart(2, '0');
    return `${day} ${months[monthIdx]} ${year}`;
  }
  const d = new Date(isoStr);
  if (isNaN(d.getTime())) return isoStr;
  return `${String(d.getDate()).padStart(2, '0')} ${months[d.getMonth()]} ${d.getFullYear()}`;
}

export function parsePdfDateToIso(dateStr: string): string {
  if (!dateStr) return '2026-07-20';
  if (/^\d{4}-\d{2}-\d{2}$/.test(dateStr)) return dateStr;
  const months: Record<string, string> = {
    january: '01',
    february: '02',
    march: '03',
    april: '04',
    may: '05',
    june: '06',
    july: '07',
    august: '08',
    september: '09',
    october: '10',
    november: '11',
    december: '12',
  };
  const parts = dateStr.trim().split(/\s+/);
  if (parts.length === 3) {
    const day = parts[0].padStart(2, '0');
    const month = months[parts[1].toLowerCase()];
    const year = parts[2];
    if (month && /^\d{4}$/.test(year)) {
      return `${year}-${month}-${day}`;
    }
  }
  return '2026-07-20';
}

export function terbilangAngka(nilai: number): string {
  const n = Math.floor(Math.abs(nilai));
  const bilangan = ['', 'Satu', 'Dua', 'Tiga', 'Empat', 'Lima', 'Enam', 'Tujuh', 'Delapan', 'Sembilan', 'Sepuluh', 'Sebelas'];
  const convert = (val: number): string => {
    if (val < 12) return bilangan[val];
    if (val < 20) return `${convert(val - 10)} Belas`;
    if (val < 100) return `${convert(Math.floor(val / 10))} Puluh ${convert(val % 10)}`.trim();
    if (val < 200) return `Seratus ${convert(val - 100)}`.trim();
    if (val < 1000) return `${convert(Math.floor(val / 100))} Ratus ${convert(val % 100)}`.trim();
    if (val < 2000) return `Seribu ${convert(val - 1000)}`.trim();
    if (val < 1000000) return `${convert(Math.floor(val / 1000))} Ribu ${convert(val % 1000)}`.trim();
    if (val < 1000000000) return `${convert(Math.floor(val / 1000000))} Juta ${convert(val % 1000000)}`.trim();
    return `${convert(Math.floor(val / 1000000000))} Miliar ${convert(val % 1000000000)}`.trim();
  };
  return n === 0 ? 'Nol' : convert(n);
}

export function terbilang(nilai: number): string {
  return `${terbilangAngka(nilai)} Rupiah`;
}
