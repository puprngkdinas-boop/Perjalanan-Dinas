import React from 'react';
import { CheckCheck, Printer } from 'lucide-react';
import { ActiveMenuTab, ASNEmployee, SPTPackage } from '../types';
import { formatRp, getASNByNo } from '../utils/formatters';
import { OfficialKopSurat } from './OfficialKopSurat';
import { RekapSourceBar } from './RekapSourceBar';

interface DaftarBayarViewProps {
  pkg: SPTPackage;
  sptPackages: SPTPackage[];
  asnDatabase: ASNEmployee[];
  onSelectPackage: (id: string) => void;
  onToggleTxStatus: (pkgId: string, personIdx: number) => void;
  onMarkAllPaid: (pkgId: string) => void;
  onEditPackage: (pkg: SPTPackage) => void;
  onSwitchTab: (tab: ActiveMenuTab) => void;
}

export const DaftarBayarView: React.FC<DaftarBayarViewProps> = ({
  pkg,
  sptPackages,
  asnDatabase,
  onSelectPackage,
  onToggleTxStatus,
  onMarkAllPaid,
  onEditPackage,
  onSwitchTab,
}) => {
  const totalBruto = pkg.petugas.reduce((acc, p) => acc + p.bruto, 0);
  const totalPfk = pkg.petugas.reduce((acc, p) => acc + p.pfk, 0);
  const totalNeto = pkg.petugas.reduce((acc, p) => acc + p.neto, 0);

  return (
    <div className="space-y-6">
      <RekapSourceBar
        activeTab="daftar-bayar"
        sptPackages={sptPackages}
        activePackage={pkg}
        onSelectPackage={onSelectPackage}
        onEditPackage={onEditPackage}
        onSwitchTab={onSwitchTab}
      />

      <div className="bg-white rounded-2xl p-4 shadow-sm border border-slate-200 flex flex-wrap items-center justify-between gap-3 no-print">
        <div>
          <h2 className="text-base font-extrabold text-[#0F294A]">
            Daftar Pembayaran Kolektif — Format Cetak A4 Landscape
          </h2>
          <p className="text-xs text-slate-500">
            Tersinkron otomatis dengan {pkg.petugas.length} Nomor Rekening ASN, SPT {pkg.nomorSpt}, & Nominal Kwitansi
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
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
            <span>Cetak Daftar Bayar (A4 Landscape)</span>
          </button>
        </div>
      </div>

      {/* Kanvas A4 Landscape (297mm) agar seluruh 10 kolom muat tanpa terpotong */}
      <div className="official-paper official-paper-landscape print-container mx-auto p-6 sm:p-8 rounded-2xl shadow-lg border border-slate-300 text-[11px] leading-snug">
        <OfficialKopSurat compact />

        <div className="text-center pb-2 mb-3">
          <h3 className="font-bold text-sm uppercase underline">
            PEMBAYARAN KOLEKTIF
          </h3>
          <p className="text-[11px] font-bold mt-0.5">
            PEMBAYARAN PERJALANAN DINAS BIDANG {pkg.bidang.toUpperCase()}, KEGIATAN PADA TANGGAL{' '}
            {pkg.tglBerangkat.toUpperCase()} S/D {pkg.tglKembali.toUpperCase()}
          </p>
          <p className="text-[10.5px] font-mono mt-0.5">
            SPT: {pkg.nomorSpt} · Kode Rekening DPA: {pkg.kodeRekening}
          </p>
        </div>

        <table className="official-table table-fixed text-[10px] mb-4">
          <thead>
            <tr className="bg-slate-100 text-center font-bold">
              <th className="w-[3.5%]">NO</th>
              <th className="w-[9.5%]">TANGGAL</th>
              <th className="w-[18%]">NAMA PENERIMA</th>
              <th className="w-[10%]">BRUTO (Rp)</th>
              <th className="w-[8.5%]">PFK (Rp)</th>
              <th className="w-[10%]">NETO (Rp)</th>
              <th className="w-[14%]">NO. REKENING</th>
              <th className="w-[11%]">BANK</th>
              <th className="w-[9.5%]">STATUS</th>
              <th className="w-[6%]">TTD</th>
            </tr>
          </thead>
          <tbody>
            {pkg.petugas.map((p, idx) => {
              const asn = getASNByNo(asnDatabase, p.asnNo);
              const isPaid = p.statusTx === 'Berhasil';
              return (
                <tr key={p.nomorSpd}>
                  <td className="text-center">{idx + 1}</td>
                  <td className="break-words">{pkg.tglBerangkat}</td>
                  <td className="font-bold break-words">{asn.nama}</td>
                  <td className="text-right tabular-nums">
                    {formatRp(p.bruto)}
                  </td>
                  <td className="text-right tabular-nums">
                    {formatRp(p.pfk)}
                  </td>
                  <td className="text-right font-bold tabular-nums">
                    {formatRp(p.neto)}
                  </td>
                  <td className="font-mono font-bold break-all">
                    {asn.rekening}
                  </td>
                  <td className="break-words">{asn.bank}</td>
                  <td className="text-center">
                    <button
                      type="button"
                      onClick={() => onToggleTxStatus(pkg.id, idx)}
                      className={`px-1.5 py-0.5 rounded text-[9.5px] font-sans font-bold cursor-pointer ${
                        isPaid
                          ? 'bg-emerald-100 text-emerald-800 border border-emerald-300'
                          : 'bg-amber-100 text-amber-800 border border-amber-300'
                      }`}
                    >
                      {isPaid ? 'TERTRANSFER' : 'PENDING'}
                    </button>
                  </td>
                  <td className="text-[9.5px] text-slate-500">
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

        <div className="grid grid-cols-2 gap-8 mt-5 text-[11px]">
          <div className="text-center">
            <p>Menyetujui,</p>
            <p className="font-bold">
              Pengguna Anggaran
              <br />
              Dinas PUPR Kab. Nagekeo,
            </p>
            <div className="h-14" />
            <p className="font-bold underline">SYARIFUDIN IBRAHIM, ST</p>
            <p>Nip. 19681102 199703 1 008</p>
          </div>
          <div className="text-center">
            <p>
              {pkg.tempatBerangkat}, {pkg.tglKembali}
            </p>
            <p className="font-bold">Bendahara Pengeluaran,</p>
            <div className="h-14" />
            <p className="font-bold underline">FLORENTINA WONGA</p>
            <p>Nip. 19780822 200312 2 006</p>
          </div>
        </div>
      </div>
    </div>
  );
};
