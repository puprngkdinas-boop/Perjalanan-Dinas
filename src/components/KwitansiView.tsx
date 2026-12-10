import React from 'react';
import { Printer } from 'lucide-react';
import { ActiveMenuTab, ASNEmployee, SPTPackage } from '../types';
import { formatRp, getASNByNo, terbilang } from '../utils/formatters';
import { OfficialKopSurat } from './OfficialKopSurat';
import { RekapSourceBar } from './RekapSourceBar';

interface KwitansiViewProps {
  pkg: SPTPackage;
  sptPackages: SPTPackage[];
  asnDatabase: ASNEmployee[];
  onSelectPackage: (id: string) => void;
  onEditPackage: (pkg: SPTPackage) => void;
  onSwitchTab: (tab: ActiveMenuTab) => void;
}

export const KwitansiView: React.FC<KwitansiViewProps> = ({
  pkg,
  sptPackages,
  asnDatabase,
  onSelectPackage,
  onEditPackage,
  onSwitchTab,
}) => {
  const firstAsn = getASNByNo(asnDatabase, pkg.petugas[0]?.asnNo || 1);
  const grandTotal = pkg.petugas.reduce((acc, p) => acc + p.bruto, 0);

  return (
    <div className="space-y-6">
      <RekapSourceBar
        activeTab="kwitansi"
        sptPackages={sptPackages}
        activePackage={pkg}
        onSelectPackage={onSelectPackage}
        onEditPackage={onEditPackage}
        onSwitchTab={onSwitchTab}
      />

      <div className="bg-white rounded-2xl p-4 shadow-sm border border-slate-200 flex flex-wrap items-center justify-between gap-3 no-print">
        <div>
          <h2 className="text-base font-extrabold text-[#0F294A]">
            Tanda Bukti Pembayaran — Format Cetak A4 Landscape
          </h2>
          <p className="text-xs text-slate-500">
            Tersinkron otomatis dengan {pkg.petugas.length} personel SPD, {pkg.lamaHari} hari dinas, dan Kode Rekening {pkg.kodeRekening}
          </p>
        </div>
        <button
          type="button"
          onClick={() => window.print()}
          className="px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-extrabold shadow flex items-center gap-1.5 cursor-pointer"
        >
          <Printer className="w-3.5 h-3.5" />
          <span>Cetak Kwitansi (A4 Landscape)</span>
        </button>
      </div>

      {/* Kanvas A4 Landscape (297mm) agar seluruh 10 kolom muat tanpa terpotong */}
      <div className="official-paper official-paper-landscape print-container mx-auto p-6 sm:p-8 rounded-2xl shadow-lg border border-slate-300 text-[11px] leading-snug">
        <OfficialKopSurat compact />

        <div className="flex justify-between items-start border-b border-black pb-2 mb-3">
          <div>
            <p className="font-extrabold text-sm uppercase underline">
              TANDA BUKTI PEMBAYARAN
            </p>
            <p className="text-[11px]">
              NOMOR BUKTI : ......... / TBP-DPUPR / {pkg.indeksBulan} /{' '}
              {pkg.indeksTahun}
            </p>
          </div>
          <div className="text-right text-[10.5px]">
            <p>Lembaran Asli</p>
            <p>Salinan 1 & 2</p>
          </div>
        </div>

        <table className="w-full mb-3 text-[11px]">
          <tbody>
            <tr>
              <td className="w-52 py-0.5">a. Bendahara Pengeluaran</td>
              <td className="w-3">:</td>
              <td className="font-bold">
                DINAS PEKERJAAN UMUM DAN PENATAAN RUANG KABUPATEN NAGEKEO
              </td>
            </tr>
            <tr>
              <td className="py-0.5">b. Telah Mengeluarkan Uang Sebesar</td>
              <td>:</td>
              <td className="font-extrabold text-xs tabular-nums">
                Rp {formatRp(grandTotal)}{' '}
                <span className="font-normal italic text-[11px] ml-2">
                  ({terbilang(grandTotal)})
                </span>
              </td>
            </tr>
            <tr>
              <td className="py-0.5">c. Kepada Nama / Alamat</td>
              <td>:</td>
              <td>
                <strong>
                  {firstAsn.nama}
                  {pkg.petugas.length > 1 ? ' dkk' : ''}
                </strong>{' '}
                — {pkg.tempatBerangkat}
              </td>
            </tr>
            <tr>
              <td className="py-0.5 align-top">d. Sebagai Pembayaran</td>
              <td className="align-top">:</td>
              <td>
                Perjalanan Dinas Bidang <strong>{pkg.bidang}</strong>.{' '}
                {pkg.maksud} di{' '}
                <strong>{pkg.tujuanList.map((t) => t.desa).join(', ')}</strong>,
                a.n.{' '}
                <strong>
                  {firstAsn.nama}
                  {pkg.petugas.length > 1 ? ` dkk (${pkg.petugas.length} Org)` : ''}
                </strong>
                , sesuai SPT dan SPPD terlampir pada tanggal {pkg.tglBerangkat}{' '}
                s/d {pkg.tglKembali}, Sumber Dana: {pkg.sumberDana} (Kode RUP:{' '}
                {pkg.kodeRup || '-'}).
              </td>
            </tr>
          </tbody>
        </table>

        <table className="official-table table-fixed text-[10px] mb-4">
          <thead>
            <tr className="bg-slate-100 text-center font-bold">
              <th className="w-[3.5%]">NO</th>
              <th className="w-[13.5%]">KODE REKENING</th>
              <th className="w-[15%]">NAMA</th>
              <th className="w-[11%]">PANGKAT/GOL</th>
              <th className="w-[18%]">NOMOR SPD & SPT</th>
              <th className="w-[4.5%]">HARI</th>
              <th className="w-[9%]">BIAYA / HARI (Rp)</th>
              <th className="w-[9%]">TRANSPORT PP (Rp)</th>
              <th className="w-[9.5%]">TOTAL (Rp)</th>
              <th className="w-[7%]">TTD</th>
            </tr>
          </thead>
          <tbody>
            {pkg.petugas.map((p, idx) => {
              const asn = getASNByNo(asnDatabase, p.asnNo);
              return (
                <tr key={p.nomorSpd}>
                  <td className="text-center">{idx + 1}.</td>
                  <td className="font-mono text-[9.5px] break-all">
                    {idx === 0 ? pkg.kodeRekening : ''}
                  </td>
                  <td className="font-bold break-words">{asn.nama}</td>
                  <td className="break-words">{asn.pangkat}</td>
                  <td className="font-mono text-[9.5px] break-words">
                    SPD: {p.nomorSpd}
                    <br />
                    SPT: {pkg.nomorSpt}
                  </td>
                  <td className="text-center tabular-nums">{pkg.lamaHari}</td>
                  <td className="text-right tabular-nums">
                    {formatRp(pkg.biayaPerHari)}
                  </td>
                  <td className="text-right tabular-nums">
                    {formatRp(pkg.transportPP)}
                  </td>
                  <td className="text-right font-bold tabular-nums">
                    {formatRp(p.bruto)}
                  </td>
                  <td className="text-[9.5px] text-slate-500">
                    {idx + 1}.......
                  </td>
                </tr>
              );
            })}
            <tr className="font-bold bg-slate-50">
              <td colSpan={8} className="text-right uppercase">
                Jumlah Total Pengeluaran (Rp)
              </td>
              <td className="text-right tabular-nums">
                Rp {formatRp(grandTotal)}
              </td>
              <td />
            </tr>
          </tbody>
        </table>

        <div className="grid grid-cols-2 gap-8 mt-5 text-[11px]">
          <div className="text-center">
            <p>Mengetahui / Menyetujui,</p>
            <p className="font-bold">Pengguna Anggaran,</p>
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
