import React from 'react';
import { CheckCheck, Printer, FilePenLine } from 'lucide-react';
import { ASNEmployee, SPTPackage } from '../types';
import { formatRp, getASNByNo } from '../utils/formatters';

interface DaftarBayarViewProps {
  pkg: SPTPackage;
  asnDatabase: ASNEmployee[];
  onToggleTxStatus: (pkgId: string, personIdx: number) => void;
  onMarkAllPaid: (pkgId: string) => void;
  onEditPackage: (pkg: SPTPackage) => void;
}

export const DaftarBayarView: React.FC<DaftarBayarViewProps> = ({
  pkg,
  asnDatabase,
  onToggleTxStatus,
  onMarkAllPaid,
  onEditPackage,
}) => {
  const totalBruto = pkg.petugas.reduce((acc, p) => acc + p.bruto, 0);
  const totalPfk = pkg.petugas.reduce((acc, p) => acc + p.pfk, 0);
  const totalNeto = pkg.petugas.reduce((acc, p) => acc + p.neto, 0);

  return (
    <div className="space-y-6">
      <div className="bg-white rounded-2xl p-4 shadow-sm border border-slate-200 flex flex-wrap items-center justify-between gap-3 no-print">
        <div>
          <h2 className="text-base font-extrabold text-[#0F294A]">
            Daftar Pembayaran Kolektif (Transfer Bank NTT Cab. Mbay)
          </h2>
          <p className="text-xs text-slate-500">
            Tersinkron otomatis dengan {pkg.petugas.length} Nomor Rekening ASN, SPT {pkg.nomorSpt}, & Nominal Kwitansi
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => onEditPackage(pkg)}
            className="px-3.5 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-[#0F294A] text-xs font-bold flex items-center gap-1.5 cursor-pointer"
          >
            <FilePenLine className="w-3.5 h-3.5" />
            <span>Edit Isian SPT</span>
          </button>
          <button
            type="button"
            onClick={() => onMarkAllPaid(pkg.id)}
            className="px-4 py-2 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-xs font-bold shadow flex items-center gap-1.5 cursor-pointer"
          >
            <CheckCheck className="w-3.5 h-3.5" />
            <span>Tandai Semua Lunas Transfer</span>
          </button>
          <button
            type="button"
            onClick={() => window.print()}
            className="px-4 py-2 rounded-xl bg-amber-500 hover:bg-amber-600 text-[#0F294A] text-xs font-extrabold shadow flex items-center gap-1.5 cursor-pointer"
          >
            <Printer className="w-3.5 h-3.5" />
            <span>Cetak Daftar Bayar</span>
          </button>
        </div>
      </div>

      <div className="official-paper print-container max-w-5xl mx-auto p-8 sm:p-10 rounded-2xl shadow-lg border border-slate-300 text-[12px] leading-snug">
        <div className="text-center border-b-2 border-black pb-3 mb-4">
          <p className="font-bold text-sm uppercase">
            PEMERINTAH KABUPATEN NAGEKEO
          </p>
          <p className="font-extrabold text-base uppercase">
            DINAS PEKERJAAN UMUM DAN PENATAAN RUANG
          </p>
          <p className="text-xs">JL. IR. SUTAMI - MBAY</p>
          <h3 className="font-bold text-sm uppercase underline mt-3">
            PEMBAYARAN KOLEKTIF
          </h3>
          <p className="text-xs font-bold mt-0.5">
            PEMBAYARAN PERJALANAN DINAS BIDANG {pkg.bidang.toUpperCase()}, KEGIATAN PADA TANGGAL{' '}
            {pkg.tglBerangkat.toUpperCase()} S/D {pkg.tglKembali.toUpperCase()}
          </p>
          <p className="text-[11px] font-mono mt-0.5">
            SPT: {pkg.nomorSpt} · Kode Rekening DPA: {pkg.kodeRekening}
          </p>
        </div>

        <table className="official-table text-[11px] mb-4">
          <thead>
            <tr className="bg-slate-100 text-center font-bold">
              <th>NO</th>
              <th>TANGGAL</th>
              <th>NAMA PENERIMA</th>
              <th>BRUTO</th>
              <th>POTONGAN PFK</th>
              <th>NETO</th>
              <th>NO. REKENING</th>
              <th>BANK</th>
              <th>STATUS TRANSAKSI</th>
              <th>TANDA TERIMA</th>
            </tr>
          </thead>
          <tbody>
            {pkg.petugas.map((p, idx) => {
              const asn = getASNByNo(asnDatabase, p.asnNo);
              const isPaid = p.statusTx === 'Berhasil';
              return (
                <tr key={p.nomorSpd}>
                  <td className="text-center">{idx + 1}</td>
                  <td className="whitespace-nowrap">{pkg.tglBerangkat}</td>
                  <td className="font-bold">{asn.nama}</td>
                  <td className="text-right tabular-nums">
                    Rp {formatRp(p.bruto)}
                  </td>
                  <td className="text-right tabular-nums">
                    Rp {formatRp(p.pfk)}
                  </td>
                  <td className="text-right font-bold tabular-nums">
                    Rp {formatRp(p.neto)}
                  </td>
                  <td className="font-mono font-bold">{asn.rekening}</td>
                  <td>{asn.bank}</td>
                  <td className="text-center">
                    <button
                      type="button"
                      onClick={() => onToggleTxStatus(pkg.id, idx)}
                      className={`px-2 py-0.5 rounded text-[10px] font-sans font-bold cursor-pointer ${
                        isPaid
                          ? 'bg-emerald-100 text-emerald-800 border border-emerald-300'
                          : 'bg-amber-100 text-amber-800 border border-amber-300'
                      }`}
                    >
                      {isPaid ? 'TERTRANSFER' : 'PENDING'}
                    </button>
                  </td>
                  <td className="w-20 text-[10px] text-slate-400">
                    {idx + 1}.......
                  </td>
                </tr>
              );
            })}
            <tr className="font-bold bg-slate-50">
              <td colSpan={3} className="text-right uppercase">
                Total Pembayaran Kolektif ({pkg.petugas.length} Org)
              </td>
              <td className="text-right tabular-nums">
                Rp {formatRp(totalBruto)}
              </td>
              <td className="text-right tabular-nums">
                Rp {formatRp(totalPfk)}
              </td>
              <td className="text-right tabular-nums">
                Rp {formatRp(totalNeto)}
              </td>
              <td colSpan={4} />
            </tr>
          </tbody>
        </table>

        <div className="grid grid-cols-2 gap-8 mt-6 text-xs">
          <div className="text-center">
            <p>Menyetujui,</p>
            <p className="font-bold">
              Pengguna Anggaran
              <br />
              Dinas PUPR Kab. Nagekeo,
            </p>
            <div className="h-16" />
            <p className="font-bold underline">SYARIFUDIN IBRAHIM, ST</p>
            <p>Nip. 19681102 199703 1 008</p>
          </div>
          <div className="text-center">
            <p>
              {pkg.tempatBerangkat}, {pkg.tglKembali}
            </p>
            <p className="font-bold">Bendahara Pengeluaran,</p>
            <div className="h-16" />
            <p className="font-bold underline">FLORENTINA WONGA</p>
            <p>Nip. 19780822 200312 2 006</p>
          </div>
        </div>
      </div>
    </div>
  );
};
