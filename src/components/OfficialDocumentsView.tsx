import React, { useState, useEffect } from 'react';
import {
  FileText,
  UserCheck,
  Stamp,
  Printer,
  Layers,
  PenLine,
  RotateCcw,
  ChevronUp,
  ChevronDown,
} from 'lucide-react';
import {
  ActiveMenuTab,
  ASNEmployee,
  DocPreviewMode,
  PetugasSPPD,
  SPTPackage,
} from '../types';
import { getASNByNo, terbilangAngka } from '../utils/formatters';
import { OfficialKopSurat } from './OfficialKopSurat';
import { RekapSourceBar } from './RekapSourceBar';

interface OfficialDocumentsViewProps {
  pkg: SPTPackage;
  sptPackages: SPTPackage[];
  asnDatabase: ASNEmployee[];
  onSelectPackage: (id: string) => void;
  onEditPackage: (pkg: SPTPackage) => void;
  onSwitchTab: (tab: ActiveMenuTab) => void;
}

interface VisumSlotDraft {
  desa: string;
  tglTiba: string;
  ke: string;
  tglBerangkat: string;
  jabatanPejabat: string;
  namaPejabat: string;
}

interface VisumSignersDraft {
  bagian1Jabatan: string;
  bagian1Nama: string;
  bagian1Pangkat: string;
  bagian1Nip: string;
  bagian5KiriTgl: string;
  bagian5KiriKepala: string;
  bagian5KiriNama: string;
  bagian5KiriNip: string;
  bagian5KananJabatan: string;
  bagian5KananNama: string;
  bagian5KananPangkat: string;
  bagian5KananNip: string;
  slots: [VisumSlotDraft, VisumSlotDraft, VisumSlotDraft];
}

const VISUM_DRAFT_STORAGE_KEY = 'sim_sppd_visum_signers_v1';

function buildDefaultVisumDraft(pkg: SPTPackage): VisumSignersDraft {
  const isSekdis = pkg.pejabatTtdKode === '2';
  const defaultJabatan = isSekdis
    ? 'a.n. Kepala Dinas Pekerjaan Umum dan Penataan Ruang\nSekretaris Dinas,'
    : 'Kepala Dinas Pekerjaan Umum\ndan Penataan Ruang Kab. Nagekeo,';
  const defaultNama = isSekdis
    ? 'ANSELMUS MERE, SE'
    : 'SYARIFUDIN IBRAHIM, ST';
  const defaultPangkat = isSekdis
    ? 'Pembina - IV/b'
    : 'Pembina Utama Muda - IV/c';
  const defaultNip = isSekdis
    ? 'Nip. 19740413 200901 1 007'
    : 'Nip. 19681102 199703 1 008';

  const buildSlot = (idx: number): VisumSlotDraft => {
    const t = pkg.tujuanList[idx];
    if (!t) {
      return {
        desa: '',
        tglTiba: '',
        ke: '',
        tglBerangkat: '',
        jabatanPejabat: '',
        namaPejabat: '',
      };
    }
    const nextDest = pkg.tujuanList[idx + 1]
      ? pkg.tujuanList[idx + 1].desa
      : pkg.tempatBerangkat;
    return {
      desa: t.desa,
      tglTiba: pkg.tglBerangkat,
      ke: nextDest,
      tglBerangkat: pkg.tglKembali,
      jabatanPejabat: t.jabatanPejabat,
      namaPejabat: t.namaPejabat,
    };
  };

  return {
    bagian1Jabatan: defaultJabatan,
    bagian1Nama: defaultNama,
    bagian1Pangkat: defaultPangkat,
    bagian1Nip: defaultNip,
    bagian5KiriTgl: '',
    bagian5KiriKepala: 'PPTK',
    bagian5KiriNama: 'ANSELMUS MERE, SE',
    bagian5KiriNip: '19740413 200901 1 007',
    bagian5KananJabatan: defaultJabatan,
    bagian5KananNama: defaultNama,
    bagian5KananPangkat: defaultPangkat,
    bagian5KananNip: defaultNip,
    slots: [buildSlot(0), buildSlot(1), buildSlot(2)],
  };
}

function loadVisumDrafts(): Record<string, VisumSignersDraft> {
  try {
    const raw = localStorage.getItem(VISUM_DRAFT_STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (parsed && typeof parsed === 'object') return parsed;
    }
  } catch {
    // ignore storage errors
  }
  return {};
}

export const OfficialDocumentsView: React.FC<OfficialDocumentsViewProps> = ({
  pkg,
  sptPackages,
  asnDatabase,
  onSelectPackage,
  onEditPackage,
  onSwitchTab,
}) => {
  const [docMode, setDocMode] = useState<DocPreviewMode>('spt');
  const [selectedPersonIdx, setSelectedPersonIdx] = useState<number>(0);
  const [showAllSpd, setShowAllSpd] = useState<boolean>(false);
  const [visumOption, setVisumOption] = useState<
    'sebelum-jalan' | 'dengan-pejabat'
  >('sebelum-jalan');
  const [showVisumEditor, setShowVisumEditor] = useState<boolean>(true);
  const [visumDrafts, setVisumDrafts] = useState<
    Record<string, VisumSignersDraft>
  >(loadVisumDrafts);

  useEffect(() => {
    setSelectedPersonIdx(0);
  }, [pkg.id]);

  useEffect(() => {
    try {
      localStorage.setItem(
        VISUM_DRAFT_STORAGE_KEY,
        JSON.stringify(visumDrafts)
      );
    } catch {
      // ignore storage errors
    }
  }, [visumDrafts]);

  const activeVisumDraft: VisumSignersDraft =
    visumDrafts[pkg.id] || buildDefaultVisumDraft(pkg);

  const updateVisumDraft = (
    updater: (prev: VisumSignersDraft) => VisumSignersDraft
  ) => {
    setVisumDrafts((prev) => {
      const current = prev[pkg.id] || buildDefaultVisumDraft(pkg);
      return {
        ...prev,
        [pkg.id]: updater(current),
      };
    });
  };

  const handleResetVisumDraft = () => {
    setVisumDrafts((prev) => {
      const next = { ...prev };
      delete next[pkg.id];
      return next;
    });
  };

  const applySignerPreset = (
    target: 'bagian1' | 'bagian5Kanan' | 'bagian5Kiri',
    presetKey: string
  ) => {
    if (!presetKey) return;

    let jabatan = '';
    let nama = '';
    let pangkat = '';
    let nip = '';
    let nipRaw = '';

    if (presetKey === 'kadis') {
      jabatan =
        'Kepala Dinas Pekerjaan Umum\ndan Penataan Ruang Kab. Nagekeo,';
      nama = 'SYARIFUDIN IBRAHIM, ST';
      pangkat = 'Pembina Utama Muda - IV/c';
      nip = 'Nip. 19681102 199703 1 008';
      nipRaw = '19681102 199703 1 008';
    } else if (presetKey === 'sekdis') {
      jabatan =
        'a.n. Kepala Dinas Pekerjaan Umum dan Penataan Ruang\nSekretaris Dinas,';
      nama = 'ANSELMUS MERE, SE';
      pangkat = 'Pembina - IV/b';
      nip = 'Nip. 19740413 200901 1 007';
      nipRaw = '19740413 200901 1 007';
    } else if (presetKey.startsWith('asn:')) {
      const asnNo = Number(presetKey.replace('asn:', ''));
      const emp = asnDatabase.find((a) => a.no === asnNo);
      if (!emp) return;
      jabatan = `${emp.jabatan},`;
      nama = emp.nama;
      pangkat = emp.pangkat;
      nip = `Nip. ${emp.nip}`;
      nipRaw = emp.nip;
    } else {
      return;
    }

    updateVisumDraft((prev) => {
      if (target === 'bagian1') {
        return {
          ...prev,
          bagian1Jabatan: jabatan,
          bagian1Nama: nama,
          bagian1Pangkat: pangkat,
          bagian1Nip: nip,
        };
      }
      if (target === 'bagian5Kanan') {
        return {
          ...prev,
          bagian5KananJabatan: jabatan,
          bagian5KananNama: nama,
          bagian5KananPangkat: pangkat,
          bagian5KananNip: nip,
        };
      }
      return {
        ...prev,
        bagian5KiriNama: nama,
        bagian5KiriNip: nipRaw,
      };
    });
  };

  const currentPetugas = pkg.petugas[selectedPersonIdx] || pkg.petugas[0];

  const isSekdis = pkg.pejabatTtdKode === '2';
  const jabatanTtd = isSekdis
    ? 'a.n. Kepala Dinas Pekerjaan Umum dan Penataan Ruang\nSekretaris Dinas,'
    : 'Kepala Dinas Pekerjaan Umum\ndan Penataan Ruang Kab. Nagekeo,';
  const namaTtd = isSekdis ? 'ANSELMUS MERE, SE' : 'SYARIFUDIN IBRAHIM, ST';
  const pangkatTtd = isSekdis ? 'Pembina - IV/b' : 'Pembina Utama Muda - IV/c';
  const nipTtd = isSekdis
    ? 'Nip. 19740413 200901 1 007'
    : 'Nip. 19681102 199703 1 008';

  const lamaTerbilang = terbilangAngka(pkg.lamaHari);

  const renderSingleSPD = (petugas: PetugasSPPD, idx: number, totalCount: number) => {
    const asn = getASNByNo(asnDatabase, petugas.asnNo);
    return (
      <div
        key={petugas.nomorSpd}
        style={{ fontFamily: 'Arial, Helvetica, sans-serif' }}
        className={
          idx > 0 ? 'pt-8 mt-8 border-t-2 border-dashed border-slate-300 print:border-0 print:pt-0 print:mt-0 print:break-before-page' : ''
        }
      >
        {idx > 0 && <OfficialKopSurat />}

        <div className="text-center mb-4">
          <h3 className="text-[15px] font-bold underline uppercase tracking-wide">
            SURAT PERJALANAN DINAS (SPD)
          </h3>
          <p className="text-[12.5px] font-medium">
            NOMOR : {petugas.nomorSpd}
          </p>
          {totalCount > 1 && (
            <p className="text-[10px] text-slate-500 mt-0.5 no-print">
              Lembar {idx + 1} dari {totalCount} Petugas
            </p>
          )}
        </div>

        <table className="official-table table-fixed text-[12px] leading-snug">
          <tbody>
            {/* 1. Pejabat Pemberi Tugas */}
            <tr>
              <td className="w-[41%]">
                <table className="w-full table-fixed spd-depan-inner">
                  <tbody>
                    <tr>
                      <td className="w-6">1.</td>
                      <td>Pejabat Pemberi Tugas</td>
                    </tr>
                  </tbody>
                </table>
              </td>
              <td className="w-[59%]">
                <table className="w-full table-fixed spd-depan-inner">
                  <tbody>
                    <tr>
                      <td className="w-3">:</td>
                      <td>Pengguna Anggaran</td>
                    </tr>
                  </tbody>
                </table>
              </td>
            </tr>

            {/* 2. Nama pegawai yang diperintahkan */}
            <tr>
              <td>
                <table className="w-full table-fixed spd-depan-inner">
                  <tbody>
                    <tr>
                      <td className="w-6">2.</td>
                      <td>Nama pegawai yang diperintahkan</td>
                    </tr>
                  </tbody>
                </table>
              </td>
              <td>
                <table className="w-full table-fixed spd-depan-inner">
                  <tbody>
                    <tr>
                      <td className="w-3">:</td>
                      <td className="uppercase">{asn.nama}</td>
                    </tr>
                  </tbody>
                </table>
              </td>
            </tr>

            {/* 3. Pangkat, Jabatan, Tingkat */}
            <tr>
              <td className="spd-row-top">
                <table className="w-full table-fixed spd-depan-inner">
                  <tbody>
                    <tr>
                      <td className="w-6">3.</td>
                      <td className="w-5">a.</td>
                      <td>Pangkat dan Golongan</td>
                    </tr>
                  </tbody>
                </table>
              </td>
              <td className="spd-row-top">
                <table className="w-full table-fixed spd-depan-inner">
                  <tbody>
                    <tr>
                      <td className="w-3">:</td>
                      <td>{asn.pangkat}</td>
                    </tr>
                  </tbody>
                </table>
              </td>
            </tr>
            <tr>
              <td className="spd-row-mid spd-jabatan-cell">
                <table className="w-full table-fixed spd-depan-inner">
                  <tbody>
                    <tr>
                      <td className="w-6" />
                      <td className="w-5">b.</td>
                      <td>Jabatan</td>
                    </tr>
                  </tbody>
                </table>
              </td>
              <td className="spd-row-mid spd-jabatan-cell">
                <table className="w-full table-fixed spd-depan-inner">
                  <tbody>
                    <tr>
                      <td className="w-3">:</td>
                      <td>{asn.jabatan}</td>
                    </tr>
                  </tbody>
                </table>
              </td>
            </tr>
            <tr>
              <td className="spd-row-bot">
                <table className="w-full table-fixed spd-depan-inner">
                  <tbody>
                    <tr>
                      <td className="w-6" />
                      <td className="w-5">c.</td>
                      <td>Tingkat menurut perjalanan dinas</td>
                    </tr>
                  </tbody>
                </table>
              </td>
              <td className="spd-row-bot">
                <table className="w-full table-fixed spd-depan-inner">
                  <tbody>
                    <tr>
                      <td className="w-3">:</td>
                      <td>{asn.tingkat}</td>
                    </tr>
                  </tbody>
                </table>
              </td>
            </tr>

            {/* 4. Maksud perjalanan dinas */}
            <tr>
              <td className="spd-maksud-cell">
                <table className="w-full table-fixed spd-depan-inner">
                  <tbody>
                    <tr>
                      <td className="w-6">4.</td>
                      <td>Maksud perjalanan dinas</td>
                    </tr>
                  </tbody>
                </table>
              </td>
              <td className="spd-maksud-cell">
                <table className="w-full table-fixed spd-depan-inner">
                  <tbody>
                    <tr>
                      <td className="w-3">:</td>
                      <td>{pkg.maksud}</td>
                    </tr>
                  </tbody>
                </table>
              </td>
            </tr>

            {/* 5. Alat angkut yang dipergunakan */}
            <tr>
              <td>
                <table className="w-full table-fixed spd-depan-inner">
                  <tbody>
                    <tr>
                      <td className="w-6">5.</td>
                      <td>Alat angkut yang dipergunakan</td>
                    </tr>
                  </tbody>
                </table>
              </td>
              <td>
                <table className="w-full table-fixed spd-depan-inner">
                  <tbody>
                    <tr>
                      <td className="w-3">:</td>
                      <td>{pkg.alatAngkut}</td>
                    </tr>
                  </tbody>
                </table>
              </td>
            </tr>

            {/* 6. Tempat berangkat & Tempat tujuan */}
            <tr>
              <td className="spd-row-top">
                <table className="w-full table-fixed spd-depan-inner">
                  <tbody>
                    <tr>
                      <td className="w-6">6.</td>
                      <td className="w-5">a.</td>
                      <td>Tempat berangkat</td>
                    </tr>
                  </tbody>
                </table>
              </td>
              <td className="spd-row-top">
                <table className="w-full table-fixed spd-depan-inner">
                  <tbody>
                    <tr>
                      <td className="w-3">:</td>
                      <td>{pkg.tempatBerangkat}</td>
                    </tr>
                  </tbody>
                </table>
              </td>
            </tr>
            <tr>
              <td className="spd-row-bot">
                <table className="w-full table-fixed spd-depan-inner">
                  <tbody>
                    <tr>
                      <td className="w-6" />
                      <td className="w-5">b.</td>
                      <td>Tempat tujuan</td>
                    </tr>
                  </tbody>
                </table>
              </td>
              <td className="spd-row-bot">
                <table className="w-full table-fixed spd-depan-inner">
                  <tbody>
                    <tr>
                      <td className="w-3">:</td>
                      <td>{pkg.tujuanList.map((t) => t.desa).join(', ')}</td>
                    </tr>
                  </tbody>
                </table>
              </td>
            </tr>

            {/* 7. Lamanya perjalanan dinas, Tanggal berangkat, Tanggal harus kembali */}
            <tr>
              <td className="spd-row-top">
                <table className="w-full table-fixed spd-depan-inner">
                  <tbody>
                    <tr>
                      <td className="w-6">7.</td>
                      <td className="w-5">a.</td>
                      <td>Lamanya perjalanan dinas</td>
                    </tr>
                  </tbody>
                </table>
              </td>
              <td className="spd-row-top">
                <table className="w-full table-fixed spd-depan-inner">
                  <tbody>
                    <tr>
                      <td className="w-3">:</td>
                      <td>
                        {pkg.lamaHari} ({lamaTerbilang}) Hari
                      </td>
                    </tr>
                  </tbody>
                </table>
              </td>
            </tr>
            <tr>
              <td className="spd-row-mid">
                <table className="w-full table-fixed spd-depan-inner">
                  <tbody>
                    <tr>
                      <td className="w-6" />
                      <td className="w-5">b.</td>
                      <td>Tanggal berangkat</td>
                    </tr>
                  </tbody>
                </table>
              </td>
              <td className="spd-row-mid">
                <table className="w-full table-fixed spd-depan-inner">
                  <tbody>
                    <tr>
                      <td className="w-3">:</td>
                      <td>{pkg.tglBerangkat}</td>
                    </tr>
                  </tbody>
                </table>
              </td>
            </tr>
            <tr>
              <td className="spd-row-bot">
                <table className="w-full table-fixed spd-depan-inner">
                  <tbody>
                    <tr>
                      <td className="w-6" />
                      <td className="w-5">c.</td>
                      <td>Tanggal harus kembali</td>
                    </tr>
                  </tbody>
                </table>
              </td>
              <td className="spd-row-bot">
                <table className="w-full table-fixed spd-depan-inner">
                  <tbody>
                    <tr>
                      <td className="w-3">:</td>
                      <td>{pkg.tglKembali}</td>
                    </tr>
                  </tbody>
                </table>
              </td>
            </tr>

            {/* 8. Pengikut */}
            <tr>
              <td className="spd-pengikut-label">
                <table className="w-full table-fixed spd-depan-inner">
                  <tbody>
                    <tr>
                      <td className="w-6">8.</td>
                      <td>Pengikut</td>
                    </tr>
                  </tbody>
                </table>
              </td>
              <td className="spd-pengikut-label">
                <table className="w-full table-fixed spd-depan-inner">
                  <tbody>
                    <tr>
                      <td className="w-3">:</td>
                      <td>&nbsp;</td>
                    </tr>
                  </tbody>
                </table>
              </td>
            </tr>
            <tr>
              <td colSpan={2} className="spd-pengikut-wrap">
                <table className="spd-pengikut-subtable">
                  <thead>
                    <tr>
                      <th className="w-8 text-left font-normal">No</th>
                      <th className="w-[37%] text-center font-normal">Nama</th>
                      <th className="w-[26%] text-center font-normal">
                        Tanggal Lahir
                      </th>
                      <th className="w-[30%] text-center font-normal">
                        Keterangan
                      </th>
                    </tr>
                  </thead>
                  <tbody>
                    {[1, 2, 3].map((num) => (
                      <tr key={num}>
                        <td className="text-left">{num}.</td>
                        <td>&nbsp;</td>
                        <td>&nbsp;</td>
                        <td>&nbsp;</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </td>
            </tr>

            {/* 9. Pembebanan anggaran & Mata anggaran */}
            <tr>
              <td className="spd-row-top">
                <table className="w-full table-fixed spd-depan-inner">
                  <tbody>
                    <tr>
                      <td className="w-6">9.</td>
                      <td className="w-5">a.</td>
                      <td>Pembebanan anggaran</td>
                    </tr>
                  </tbody>
                </table>
              </td>
              <td className="spd-row-top">
                <table className="w-full table-fixed spd-depan-inner">
                  <tbody>
                    <tr>
                      <td className="w-3">:</td>
                      <td>DPA Dinas Pekerjaan Umum Dan Penataan Ruang</td>
                    </tr>
                  </tbody>
                </table>
              </td>
            </tr>
            <tr>
              <td className="spd-row-bot">
                <table className="w-full table-fixed spd-depan-inner">
                  <tbody>
                    <tr>
                      <td className="w-6" />
                      <td className="w-5">b.</td>
                      <td>Mata anggaran</td>
                    </tr>
                  </tbody>
                </table>
              </td>
              <td className="spd-row-bot">
                <table className="w-full table-fixed spd-depan-inner">
                  <tbody>
                    <tr>
                      <td className="w-3">:</td>
                      <td>{pkg.kodeRekening}</td>
                    </tr>
                  </tbody>
                </table>
              </td>
            </tr>

            {/* 10. Keterangan lain-lain */}
            <tr>
              <td>
                <table className="w-full table-fixed spd-depan-inner">
                  <tbody>
                    <tr>
                      <td className="w-6">10.</td>
                      <td>Keterangan lain-lain</td>
                    </tr>
                  </tbody>
                </table>
              </td>
              <td>
                <table className="w-full table-fixed spd-depan-inner">
                  <tbody>
                    <tr>
                      <td className="w-3">:</td>
                      <td>&nbsp;</td>
                    </tr>
                  </tbody>
                </table>
              </td>
            </tr>
          </tbody>
        </table>

        <div className="mt-8 flex justify-end">
          <div className="w-72 text-center text-[12px] leading-snug">
            <p className="whitespace-pre-line">{jabatanTtd}</p>
            <div className="h-16" />
            <p className="font-bold underline uppercase">{namaTtd}</p>
            <p>{pangkatTtd}</p>
            <p>{nipTtd}</p>
          </div>
        </div>
      </div>
    );
  };

  return (
    <div className="space-y-5">
      <RekapSourceBar
        activeTab="dokumen-spt"
        sptPackages={sptPackages}
        activePackage={pkg}
        onSelectPackage={onSelectPackage}
        onEditPackage={onEditPackage}
        onSwitchTab={onSwitchTab}
      />

      {/* Toolbar Kontrol Dokumen */}
      <div className="bg-white rounded-2xl p-4 shadow-sm border border-slate-200 flex flex-col lg:flex-row lg:items-center justify-between gap-4 no-print">
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => setDocMode('spt')}
            className={`px-4 py-2 rounded-xl text-xs font-bold flex items-center gap-1.5 transition-all cursor-pointer ${
              docMode === 'spt'
                ? 'bg-[#0F294A] text-white shadow'
                : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
            }`}
          >
            <FileText
              className={`w-3.5 h-3.5 ${
                docMode === 'spt' ? 'text-amber-400' : 'text-slate-600'
              }`}
            />
            <span>Surat Perintah Tugas (SPT Kolektif)</span>
          </button>

          <button
            type="button"
            onClick={() => setDocMode('spd')}
            className={`px-4 py-2 rounded-xl text-xs font-bold flex items-center gap-1.5 transition-all cursor-pointer ${
              docMode === 'spd'
                ? 'bg-[#0F294A] text-white shadow'
                : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
            }`}
          >
            <UserCheck
              className={`w-3.5 h-3.5 ${
                docMode === 'spd' ? 'text-amber-400' : 'text-blue-600'
              }`}
            />
            <span>Surat Perjalanan Dinas (SPD · {pkg.petugas.length} Org)</span>
          </button>

          <button
            type="button"
            onClick={() => setDocMode('visum')}
            className={`px-4 py-2 rounded-xl text-xs font-bold flex items-center gap-1.5 transition-all cursor-pointer ${
              docMode === 'visum'
                ? 'bg-[#0F294A] text-white shadow'
                : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
            }`}
          >
            <Stamp
              className={`w-3.5 h-3.5 ${
                docMode === 'visum' ? 'text-amber-400' : 'text-emerald-600'
              }`}
            />
            <span>Lembar Belakang / Visum Tujuan</span>
          </button>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          {docMode === 'spd' && (
            <>
              <button
                type="button"
                onClick={() => setShowAllSpd((prev) => !prev)}
                className={`px-3 py-1.5 rounded-xl text-xs font-bold flex items-center gap-1.5 border cursor-pointer ${
                  showAllSpd
                    ? 'bg-blue-600 text-white border-blue-600'
                    : 'bg-blue-50 text-blue-800 border-blue-200 hover:bg-blue-100'
                }`}
              >
                <Layers className="w-3.5 h-3.5" />
                <span>
                  {showAllSpd
                    ? `Menampilkan Semua (${pkg.petugas.length} SPD)`
                    : `Tampilkan Semua (${pkg.petugas.length} SPD)`}
                </span>
              </button>

              {!showAllSpd && (
                <select
                  value={selectedPersonIdx}
                  onChange={(e) => setSelectedPersonIdx(Number(e.target.value))}
                  className="px-3 py-1.5 rounded-xl border border-slate-300 text-xs font-bold text-[#0F294A] bg-white"
                >
                  {pkg.petugas.map((p, idx) => {
                    const asn = getASNByNo(asnDatabase, p.asnNo);
                    return (
                      <option key={p.nomorSpd} value={idx}>
                        SPD #{idx + 1}: {asn.nama} ({p.nomorSpd})
                      </option>
                    );
                  })}
                </select>
              )}
            </>
          )}

          {docMode === 'visum' && (
            <div className="flex flex-wrap items-center gap-1.5 bg-slate-100 p-1 rounded-xl border border-slate-200">
              <button
                type="button"
                onClick={() => setVisumOption('sebelum-jalan')}
                className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all cursor-pointer ${
                  visumOption === 'sebelum-jalan'
                    ? 'bg-[#0F294A] text-white shadow-sm'
                    : 'text-slate-600 hover:text-[#0F294A]'
                }`}
              >
                Opsi 1: Pergi (Sebelum Jalan)
              </button>
              <button
                type="button"
                onClick={() => setVisumOption('dengan-pejabat')}
                className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all cursor-pointer ${
                  visumOption === 'dengan-pejabat'
                    ? 'bg-[#0F294A] text-white shadow-sm'
                    : 'text-slate-600 hover:text-[#0F294A]'
                }`}
              >
                Opsi 2: Pulang (Cetak Kades / Aparat)
              </button>
            </div>
          )}

          <button
            type="button"
            onClick={() => window.print()}
            className="px-4 py-2 rounded-xl bg-amber-500 hover:bg-amber-600 text-[#0F294A] text-xs font-extrabold shadow flex items-center gap-1.5 cursor-pointer"
          >
            <Printer className="w-3.5 h-3.5" />
            <span>
              {docMode === 'visum'
                ? visumOption === 'sebelum-jalan'
                  ? 'Cetak Opsi 1 (Pergi)'
                  : 'Cetak Opsi 2 (Pulang)'
                : 'Cetak A4 Portrait'}
            </span>
          </button>
        </div>
      </div>

      {docMode === 'visum' && (
        <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden no-print">
          <div className="bg-blue-50/80 border-b border-blue-200 px-4 py-2.5 flex flex-wrap items-center justify-between gap-2">
            <div className="text-xs text-blue-900">
              {visumOption === 'sebelum-jalan' ? (
                <span>
                  <strong>Opsi 1 — Pergi (Sebelum Jalan):</strong> Mencetak
                  Bagian I, seluruh garis &amp; label tabel II–VII, serta
                  penandatangan Bagian V (PPTK &amp; PA). Kolom II–IV sengaja
                  dikosongkan untuk dicetak ulang saat pulang pada kertas yang
                  sama.
                </span>
              ) : (
                <span>
                  <strong>Opsi 2 — Pulang (Overprint Kertas Sama):</strong>{' '}
                  Hanya mencetak data tujuan &amp; nama Kepala Desa / aparat
                  desa pada Kolom II–IV (teks hitam) tepat di posisi kertas Opsi
                  1. Garis tabel dan teks abu-abu hanya panduan layar dan{' '}
                  <strong>tidak ikut tercetak</strong> agar tidak dobel.
                </span>
              )}
            </div>
            <div className="flex items-center gap-2 shrink-0">
              <button
                type="button"
                onClick={handleResetVisumDraft}
                className="px-2.5 py-1.5 rounded-lg bg-white hover:bg-slate-100 border border-slate-300 text-slate-700 text-[11px] font-bold flex items-center gap-1 cursor-pointer"
                title="Kembalikan nama penandatangan ke bawaan paket SPT"
              >
                <RotateCcw className="w-3 h-3" />
                <span>Reset Default</span>
              </button>
              <button
                type="button"
                onClick={() => setShowVisumEditor((prev) => !prev)}
                className="px-3 py-1.5 rounded-lg bg-[#0F294A] hover:bg-blue-900 text-white text-[11px] font-bold flex items-center gap-1.5 cursor-pointer"
              >
                <PenLine className="w-3 h-3 text-amber-400" />
                <span>
                  {showVisumEditor
                    ? 'Sembunyikan Isian Penandatangan'
                    : 'Isi / Ubah Penandatangan'}
                </span>
                {showVisumEditor ? (
                  <ChevronUp className="w-3.5 h-3.5" />
                ) : (
                  <ChevronDown className="w-3.5 h-3.5" />
                )}
              </button>
            </div>
          </div>

          {showVisumEditor && (
            <div className="p-4 space-y-4 text-xs bg-slate-50/70">
              {visumOption === 'sebelum-jalan' ? (
                <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
                  {/* Panel Bagian I */}
                  <div className="bg-white rounded-xl border border-slate-200 p-3.5 space-y-2.5">
                    <div className="flex items-center justify-between gap-2 border-b border-slate-100 pb-2">
                      <h4 className="font-extrabold text-[#0F294A] text-[12px]">
                        Bagian I · Berangkat (Kanan Atas)
                      </h4>
                      <select
                        defaultValue=""
                        onChange={(e) => {
                          applySignerPreset('bagian1', e.target.value);
                          e.target.value = '';
                        }}
                        className="px-2 py-1 rounded-lg border border-slate-300 text-[11px] font-semibold bg-slate-50 max-w-[145px]"
                      >
                        <option value="">Pilih Cepat ASN...</option>
                        <option value="kadis">Kepala Dinas</option>
                        <option value="sekdis">Sekretaris Dinas</option>
                        {asnDatabase.map((emp) => (
                          <option key={emp.no} value={`asn:${emp.no}`}>
                            {emp.nama}
                          </option>
                        ))}
                      </select>
                    </div>

                    <div>
                      <label className="block text-[11px] font-bold text-slate-600 mb-1">
                        Jabatan Penandatangan
                      </label>
                      <textarea
                        rows={2}
                        value={activeVisumDraft.bagian1Jabatan}
                        onChange={(e) =>
                          updateVisumDraft((prev) => ({
                            ...prev,
                            bagian1Jabatan: e.target.value,
                          }))
                        }
                        className="w-full px-2.5 py-1.5 rounded-lg border border-slate-300 text-xs bg-white"
                      />
                    </div>
                    <div>
                      <label className="block text-[11px] font-bold text-slate-600 mb-1">
                        Nama Pejabat
                      </label>
                      <input
                        type="text"
                        value={activeVisumDraft.bagian1Nama}
                        onChange={(e) =>
                          updateVisumDraft((prev) => ({
                            ...prev,
                            bagian1Nama: e.target.value,
                          }))
                        }
                        className="w-full px-2.5 py-1.5 rounded-lg border border-slate-300 text-xs font-bold bg-white"
                      />
                    </div>
                    <div className="grid grid-cols-2 gap-2">
                      <div>
                        <label className="block text-[11px] font-bold text-slate-600 mb-1">
                          Pangkat / Gol
                        </label>
                        <input
                          type="text"
                          value={activeVisumDraft.bagian1Pangkat}
                          onChange={(e) =>
                            updateVisumDraft((prev) => ({
                              ...prev,
                              bagian1Pangkat: e.target.value,
                            }))
                          }
                          className="w-full px-2.5 py-1.5 rounded-lg border border-slate-300 text-xs bg-white"
                        />
                      </div>
                      <div>
                        <label className="block text-[11px] font-bold text-slate-600 mb-1">
                          NIP
                        </label>
                        <input
                          type="text"
                          value={activeVisumDraft.bagian1Nip}
                          onChange={(e) =>
                            updateVisumDraft((prev) => ({
                              ...prev,
                              bagian1Nip: e.target.value,
                            }))
                          }
                          className="w-full px-2.5 py-1.5 rounded-lg border border-slate-300 text-xs bg-white"
                        />
                      </div>
                    </div>
                  </div>

                  {/* Panel Bagian V Kiri (PPTK / Penerima) */}
                  <div className="bg-white rounded-xl border border-slate-200 p-3.5 space-y-2.5">
                    <div className="flex items-center justify-between gap-2 border-b border-slate-100 pb-2">
                      <h4 className="font-extrabold text-[#0F294A] text-[12px]">
                        Bagian V Kiri · Tiba Kembali
                      </h4>
                      <select
                        defaultValue=""
                        onChange={(e) => {
                          applySignerPreset('bagian5Kiri', e.target.value);
                          e.target.value = '';
                        }}
                        className="px-2 py-1 rounded-lg border border-slate-300 text-[11px] font-semibold bg-slate-50 max-w-[145px]"
                      >
                        <option value="">Pilih Cepat ASN...</option>
                        <option value="sekdis">Sekretaris Dinas</option>
                        <option value="kadis">Kepala Dinas</option>
                        {asnDatabase.map((emp) => (
                          <option key={emp.no} value={`asn:${emp.no}`}>
                            {emp.nama}
                          </option>
                        ))}
                      </select>
                    </div>

                    <div>
                      <label className="block text-[11px] font-bold text-slate-600 mb-1">
                        Jabatan (Kepala :)
                      </label>
                      <input
                        type="text"
                        value={activeVisumDraft.bagian5KiriKepala}
                        onChange={(e) =>
                          updateVisumDraft((prev) => ({
                            ...prev,
                            bagian5KiriKepala: e.target.value,
                          }))
                        }
                        placeholder="PPTK"
                        className="w-full px-2.5 py-1.5 rounded-lg border border-slate-300 text-xs bg-white"
                      />
                    </div>
                    <div>
                      <label className="block text-[11px] font-bold text-slate-600 mb-1">
                        Nama Penandatangan
                      </label>
                      <input
                        type="text"
                        value={activeVisumDraft.bagian5KiriNama}
                        onChange={(e) =>
                          updateVisumDraft((prev) => ({
                            ...prev,
                            bagian5KiriNama: e.target.value,
                          }))
                        }
                        className="w-full px-2.5 py-1.5 rounded-lg border border-slate-300 text-xs font-bold bg-white"
                      />
                    </div>
                    <div>
                      <label className="block text-[11px] font-bold text-slate-600 mb-1">
                        NIP
                      </label>
                      <input
                        type="text"
                        value={activeVisumDraft.bagian5KiriNip}
                        onChange={(e) =>
                          updateVisumDraft((prev) => ({
                            ...prev,
                            bagian5KiriNip: e.target.value,
                          }))
                        }
                        className="w-full px-2.5 py-1.5 rounded-lg border border-slate-300 text-xs bg-white"
                      />
                    </div>
                  </div>

                  {/* Panel Bagian V Kanan (PA / Pemeriksa Akhir) */}
                  <div className="bg-white rounded-xl border border-slate-200 p-3.5 space-y-2.5">
                    <div className="flex items-center justify-between gap-2 border-b border-slate-100 pb-2">
                      <h4 className="font-extrabold text-[#0F294A] text-[12px]">
                        Bagian V Kanan · Pemeriksa (PA)
                      </h4>
                      <select
                        defaultValue=""
                        onChange={(e) => {
                          applySignerPreset('bagian5Kanan', e.target.value);
                          e.target.value = '';
                        }}
                        className="px-2 py-1 rounded-lg border border-slate-300 text-[11px] font-semibold bg-slate-50 max-w-[145px]"
                      >
                        <option value="">Pilih Cepat ASN...</option>
                        <option value="kadis">Kepala Dinas</option>
                        <option value="sekdis">Sekretaris Dinas</option>
                        {asnDatabase.map((emp) => (
                          <option key={emp.no} value={`asn:${emp.no}`}>
                            {emp.nama}
                          </option>
                        ))}
                      </select>
                    </div>

                    <div>
                      <label className="block text-[11px] font-bold text-slate-600 mb-1">
                        Jabatan Penandatangan
                      </label>
                      <textarea
                        rows={2}
                        value={activeVisumDraft.bagian5KananJabatan}
                        onChange={(e) =>
                          updateVisumDraft((prev) => ({
                            ...prev,
                            bagian5KananJabatan: e.target.value,
                          }))
                        }
                        className="w-full px-2.5 py-1.5 rounded-lg border border-slate-300 text-xs bg-white"
                      />
                    </div>
                    <div>
                      <label className="block text-[11px] font-bold text-slate-600 mb-1">
                        Nama Pejabat
                      </label>
                      <input
                        type="text"
                        value={activeVisumDraft.bagian5KananNama}
                        onChange={(e) =>
                          updateVisumDraft((prev) => ({
                            ...prev,
                            bagian5KananNama: e.target.value,
                          }))
                        }
                        className="w-full px-2.5 py-1.5 rounded-lg border border-slate-300 text-xs font-bold bg-white"
                      />
                    </div>
                    <div className="grid grid-cols-2 gap-2">
                      <div>
                        <label className="block text-[11px] font-bold text-slate-600 mb-1">
                          Pangkat / Gol
                        </label>
                        <input
                          type="text"
                          value={activeVisumDraft.bagian5KananPangkat}
                          onChange={(e) =>
                            updateVisumDraft((prev) => ({
                              ...prev,
                              bagian5KananPangkat: e.target.value,
                            }))
                          }
                          className="w-full px-2.5 py-1.5 rounded-lg border border-slate-300 text-xs bg-white"
                        />
                      </div>
                      <div>
                        <label className="block text-[11px] font-bold text-slate-600 mb-1">
                          NIP
                        </label>
                        <input
                          type="text"
                          value={activeVisumDraft.bagian5KananNip}
                          onChange={(e) =>
                            updateVisumDraft((prev) => ({
                              ...prev,
                              bagian5KananNip: e.target.value,
                            }))
                          }
                          className="w-full px-2.5 py-1.5 rounded-lg border border-slate-300 text-xs bg-white"
                        />
                      </div>
                    </div>
                  </div>
                </div>
              ) : (
                <div className="bg-white rounded-xl border border-slate-200 p-3.5 space-y-3">
                  <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 pb-2">
                    <h4 className="font-extrabold text-[#0F294A] text-[12px]">
                      Isian Opsi 2 (Pulang) · Kepala Desa / Aparat Desa
                      Tujuan (Kolom II, III, IV)
                    </h4>
                    <div className="flex items-center gap-1.5">
                      <span className="text-[11px] font-bold text-slate-600">
                        Tgl Tiba Kembali (Bag. V):
                      </span>
                      <input
                        type="text"
                        value={activeVisumDraft.bagian5KiriTgl}
                        onChange={(e) =>
                          updateVisumDraft((prev) => ({
                            ...prev,
                            bagian5KiriTgl: e.target.value,
                          }))
                        }
                        placeholder="Kosongkan / isi tgl"
                        className="px-2 py-1 rounded-lg border border-slate-300 text-[11px] bg-white w-36"
                      />
                      <button
                        type="button"
                        onClick={() =>
                          updateVisumDraft((prev) => ({
                            ...prev,
                            bagian5KiriTgl: prev.bagian5KiriTgl
                              ? ''
                              : pkg.tglKembali,
                          }))
                        }
                        className="px-2 py-1 rounded-lg bg-slate-100 hover:bg-slate-200 border border-slate-300 text-[10px] font-bold cursor-pointer"
                      >
                        {activeVisumDraft.bagian5KiriTgl
                          ? 'Kosongkan'
                          : 'Isi Tgl Kembali'}
                      </button>
                    </div>
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                    {(['II', 'III', 'IV'] as const).map((roman, slotIdx) => {
                      const slot = activeVisumDraft.slots[slotIdx];
                      const updateSlot = (patch: Partial<VisumSlotDraft>) => {
                        updateVisumDraft((prev) => {
                          const nextSlots = [...prev.slots] as [
                            VisumSlotDraft,
                            VisumSlotDraft,
                            VisumSlotDraft,
                          ];
                          nextSlots[slotIdx] = { ...slot, ...patch };
                          return { ...prev, slots: nextSlots };
                        });
                      };

                      return (
                        <div
                          key={roman}
                          className="rounded-xl border border-slate-200 bg-slate-50/70 p-3 space-y-2"
                        >
                          <div className="flex items-center justify-between">
                            <span className="font-extrabold text-[#0F294A]">
                              Kolom {roman}
                            </span>
                            {(slot.desa || slot.namaPejabat) && (
                              <button
                                type="button"
                                onClick={() =>
                                  updateSlot({
                                    desa: '',
                                    tglTiba: '',
                                    ke: '',
                                    tglBerangkat: '',
                                    jabatanPejabat: '',
                                    namaPejabat: '',
                                  })
                                }
                                className="text-[10px] font-bold text-rose-600 hover:underline cursor-pointer"
                              >
                                Kosongkan Baris {roman}
                              </button>
                            )}
                          </div>

                          <div className="grid grid-cols-2 gap-2">
                            <div>
                              <label className="block text-[10px] font-bold text-slate-600 mb-0.5">
                                Tiba / Berangkat dari
                              </label>
                              <input
                                type="text"
                                value={slot.desa}
                                onChange={(e) =>
                                  updateSlot({ desa: e.target.value })
                                }
                                placeholder="Contoh: Desa Tendatoto"
                                className="w-full px-2 py-1 rounded-lg border border-slate-300 text-[11px] bg-white"
                              />
                            </div>
                            <div>
                              <label className="block text-[10px] font-bold text-slate-600 mb-0.5">
                                Ke (Tujuan Berikutnya)
                              </label>
                              <input
                                type="text"
                                value={slot.ke}
                                onChange={(e) =>
                                  updateSlot({ ke: e.target.value })
                                }
                                placeholder="Contoh: Mbay"
                                className="w-full px-2 py-1 rounded-lg border border-slate-300 text-[11px] bg-white"
                              />
                            </div>
                          </div>

                          <div className="grid grid-cols-2 gap-2">
                            <div>
                              <label className="block text-[10px] font-bold text-slate-600 mb-0.5">
                                Tanggal Tiba
                              </label>
                              <input
                                type="text"
                                value={slot.tglTiba}
                                onChange={(e) =>
                                  updateSlot({ tglTiba: e.target.value })
                                }
                                placeholder="Tgl tiba"
                                className="w-full px-2 py-1 rounded-lg border border-slate-300 text-[11px] bg-white"
                              />
                            </div>
                            <div>
                              <label className="block text-[10px] font-bold text-slate-600 mb-0.5">
                                Tanggal Berangkat
                              </label>
                              <input
                                type="text"
                                value={slot.tglBerangkat}
                                onChange={(e) =>
                                  updateSlot({ tglBerangkat: e.target.value })
                                }
                                placeholder="Tgl berangkat"
                                className="w-full px-2 py-1 rounded-lg border border-slate-300 text-[11px] bg-white"
                              />
                            </div>
                          </div>

                          <div>
                            <label className="block text-[10px] font-bold text-slate-600 mb-0.5">
                              Jabatan Kades / Aparat Desa
                            </label>
                            <input
                              type="text"
                              value={slot.jabatanPejabat}
                              onChange={(e) =>
                                updateSlot({ jabatanPejabat: e.target.value })
                              }
                              placeholder="Contoh: Kepala Desa Tendatoto"
                              className="w-full px-2 py-1 rounded-lg border border-slate-300 text-[11px] bg-white"
                            />
                          </div>

                          <div>
                            <label className="block text-[10px] font-bold text-slate-600 mb-0.5">
                              Nama Kepala Desa / Aparat
                            </label>
                            <input
                              type="text"
                              value={slot.namaPejabat}
                              onChange={(e) =>
                                updateSlot({ namaPejabat: e.target.value })
                              }
                              placeholder="Contoh: Albertus Dae"
                              className="w-full px-2 py-1 rounded-lg border border-slate-300 text-[11px] font-bold bg-white"
                            />
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>
              )}
            </div>
          )}
        </div>
      )}

      {/* Kanvas Kertas Resmi Dinas (A4 Portrait) */}
      <div className="official-paper official-paper-portrait print-container mx-auto p-6 sm:p-10 rounded-2xl shadow-lg border border-slate-300 text-[12.5px] leading-relaxed">
        {docMode !== 'visum' && <OfficialKopSurat />}

        {/* MODE 1: SPT KOLEKTIF */}
        {docMode === 'spt' && (
          <div>
            <div className="text-center mb-5">
              <h3 className="text-base font-bold underline uppercase tracking-wider">
                SURAT PERINTAH TUGAS (SPT)
              </h3>
              <p className="font-bold">Nomor: {pkg.nomorSpt}</p>
            </div>

            <table className="w-full mb-4">
              <tbody>
                <tr>
                  <td className="w-48 font-bold align-top py-1">
                    1. Pejabat Pemberi Tugas
                  </td>
                  <td className="w-4 align-top py-1">:</td>
                  <td className="py-1 font-bold">Pengguna Anggaran</td>
                </tr>
                <tr>
                  <td className="font-bold align-top py-1">2. Penerima Tugas</td>
                  <td className="align-top py-1">:</td>
                  <td className="py-1">
                    <table className="w-full">
                      <tbody>
                        {pkg.petugas.map((p, idx) => {
                          const asn = getASNByNo(asnDatabase, p.asnNo);
                          return (
                            <React.Fragment key={p.nomorSpd}>
                              <tr>
                                <td className="w-8 font-bold align-top">
                                  {idx + 1}).
                                </td>
                                <td className="w-20 align-top">Nama</td>
                                <td className="w-4 align-top">:</td>
                                <td className="font-bold align-top">{asn.nama}</td>
                              </tr>
                              <tr>
                                <td />
                                <td className="align-top">NIP.</td>
                                <td className="align-top">:</td>
                                <td className="align-top">{asn.nip}</td>
                              </tr>
                              <tr>
                                <td />
                                <td className="pb-2 align-top">Jabatan</td>
                                <td className="pb-2 align-top">:</td>
                                <td className="pb-2 align-top">
                                  {asn.jabatan}
                                </td>
                              </tr>
                            </React.Fragment>
                          );
                        })}
                      </tbody>
                    </table>
                  </td>
                </tr>
                <tr>
                  <td className="font-bold align-top py-1">
                    3. Maksud Perjalanan Dinas
                  </td>
                  <td className="align-top py-1">:</td>
                  <td className="py-1">{pkg.maksud}</td>
                </tr>
                <tr>
                  <td className="font-bold align-top py-1">
                    4. Alat Angkut yang Digunakan
                  </td>
                  <td className="align-top py-1">:</td>
                  <td className="py-1">{pkg.alatAngkut}</td>
                </tr>
                <tr>
                  <td className="font-bold align-top py-1">
                    5. a. Tempat Berangkat
                  </td>
                  <td className="align-top py-1">:</td>
                  <td className="py-1">{pkg.tempatBerangkat}</td>
                </tr>
                <tr>
                  <td className="font-bold align-top py-1 pl-4">
                    b. Tempat Tujuan
                  </td>
                  <td className="align-top py-1">:</td>
                  <td className="py-1 font-bold">
                    {pkg.tujuanList.map((t) => t.desa).join('; ')}
                  </td>
                </tr>
                <tr>
                  <td className="font-bold align-top py-1">
                    6. Lamanya Perjalanan Dinas
                  </td>
                  <td className="align-top py-1">:</td>
                  <td className="py-1">
                    {pkg.lamaHari} ({lamaTerbilang}) Hari
                  </td>
                </tr>
                <tr>
                  <td className="font-bold align-top py-1 pl-4">
                    a. Tanggal Berangkat
                  </td>
                  <td className="align-top py-1">:</td>
                  <td className="py-1">{pkg.tglBerangkat}</td>
                </tr>
                <tr>
                  <td className="font-bold align-top py-1 pl-4">
                    b. Tanggal Harus Kembali
                  </td>
                  <td className="align-top py-1">:</td>
                  <td className="py-1">{pkg.tglKembali}</td>
                </tr>
                <tr>
                  <td className="font-bold align-top py-1">
                    7. Pembebanan Anggaran
                  </td>
                  <td className="align-top py-1">:</td>
                  <td className="py-1">
                    Bidang {pkg.bidang} · Kode Rek.{' '}
                    <span className="font-mono">{pkg.kodeRekening}</span>
                  </td>
                </tr>
              </tbody>
            </table>

            <div className="mt-8 flex justify-end">
              <div className="w-72 text-left">
                <p>Ditetapkan di : {pkg.tempatBerangkat}</p>
                <p className="border-b border-black pb-1 mb-2">
                  Pada Tanggal : {pkg.tglTtd}
                </p>
                <p className="font-bold leading-snug whitespace-pre-line">
                  {jabatanTtd}
                </p>
                <div className="h-16 flex items-center">
                  <span className="text-[10px] italic text-slate-400 border border-dashed border-slate-300 px-2 py-1 rounded">
                    [Stempel & TTD Dinas PUPR Nagekeo]
                  </span>
                </div>
                <p className="font-bold underline uppercase">{namaTtd}</p>
                <p>{pangkatTtd}</p>
                <p>{nipTtd}</p>
              </div>
            </div>
          </div>
        )}

        {/* MODE 2: SPD INDIVIDUAL (1 ORANG ATAU SEMUA 1..N ORANG) */}
        {docMode === 'spd' &&
          (showAllSpd
            ? pkg.petugas.map((p, idx) =>
                renderSingleSPD(p, idx, pkg.petugas.length)
              )
            : currentPetugas &&
              renderSingleSPD(
                currentPetugas,
                selectedPersonIdx,
                pkg.petugas.length
              ))}

        {/* MODE 3: LEMBAR BELAKANG / VISUM */}
        {docMode === 'visum' && (
          <div
            className={`text-[11.5px] leading-snug ${
              visumOption === 'dengan-pejabat' ? 'visum-overprint-mode' : ''
            }`}
          >
            {/* Bagian I (Kanan Atas di Luar Tabel Berbingkai — Hanya Opsi 1 Pergi) */}
            <div
              className={`flex justify-end mb-2 ${
                visumOption === 'dengan-pejabat' ? 'visum-overprint-guide' : ''
              }`}
            >
              <div className="w-1/2 pl-3">
                <table className="w-full table-fixed visum-inner-table">
                  <tbody>
                    <tr>
                      <td className="w-6">I.</td>
                      <td className="w-36">
                        Berangkat dari
                        <br />
                        (Tempat kedudukan)
                      </td>
                      <td className="w-3">:</td>
                      <td>{pkg.tempatBerangkat}</td>
                    </tr>
                    <tr>
                      <td />
                      <td>Ke</td>
                      <td>:</td>
                      <td>{pkg.tujuanList[0]?.desa || '-'}</td>
                    </tr>
                    <tr>
                      <td className="pt-1.5" />
                      <td className="pt-1.5">Pada Tanggal</td>
                      <td className="pt-1.5">:</td>
                      <td className="pt-1.5">{pkg.tglBerangkat}</td>
                    </tr>
                  </tbody>
                </table>

                <div className="mt-1 pl-6 text-center">
                  <p className="leading-snug whitespace-pre-line">
                    {activeVisumDraft.bagian1Jabatan}
                  </p>
                  <div className="h-14" />
                  <p className="font-bold underline uppercase">
                    {activeVisumDraft.bagian1Nama}
                  </p>
                  <p>{activeVisumDraft.bagian1Pangkat}</p>
                  <p>{activeVisumDraft.bagian1Nip}</p>
                </div>
              </div>
            </div>

            {/* Tabel Berbingkai II sampai VII (Koordinat identik antara Opsi 1 & Opsi 2) */}
            <table className="official-table table-fixed text-[11.5px]">
              <tbody>
                {(['II.', 'III.', 'IV.'] as const).map((roman, slotIdx) => {
                  const slot = activeVisumDraft.slots[slotIdx];
                  const isOpsi2 = visumOption === 'dengan-pejabat';
                  const hasSlotData = Boolean(
                    slot.desa ||
                      slot.jabatanPejabat ||
                      slot.namaPejabat ||
                      slot.tglTiba ||
                      slot.tglBerangkat
                  );
                  const showOpsi2Text = isOpsi2 && hasSlotData;
                  const opsi1GuideClass = isOpsi2
                    ? 'visum-overprint-guide'
                    : '';
                  const opsi2ValueClass = showOpsi2Text ? '' : 'invisible';

                  return (
                    <tr key={roman}>
                      <td className="w-1/2 p-2.5">
                        <table className="w-full table-fixed visum-inner-table">
                          <tbody>
                            <tr>
                              <td className={`w-6 ${opsi1GuideClass}`}>
                                {roman}
                              </td>
                              <td className={`w-24 ${opsi1GuideClass}`}>
                                Tiba di
                              </td>
                              <td className={`w-3 ${opsi1GuideClass}`}>:</td>
                              <td className={opsi2ValueClass}>
                                {slot.desa || '\u00A0'}
                              </td>
                            </tr>
                            <tr>
                              <td className={opsi1GuideClass} />
                              <td className={opsi1GuideClass}>Pada Tanggal</td>
                              <td className={opsi1GuideClass}>:</td>
                              <td className={opsi2ValueClass}>
                                {slot.tglTiba || '\u00A0'}
                              </td>
                            </tr>
                          </tbody>
                        </table>
                        <div className={`mt-2 text-center ${opsi2ValueClass}`}>
                          <p>{slot.jabatanPejabat || '\u00A0'}</p>
                          <div className="h-14" />
                          <p className="font-bold underline">
                            {slot.namaPejabat || '\u00A0'}
                          </p>
                        </div>
                      </td>

                      <td className="w-1/2 p-2.5">
                        <table className="w-full table-fixed visum-inner-table">
                          <tbody>
                            <tr>
                              <td className={`w-24 ${opsi1GuideClass}`}>
                                Berangkat dari
                              </td>
                              <td className={`w-3 ${opsi1GuideClass}`}>:</td>
                              <td className={opsi2ValueClass}>
                                {slot.desa || '\u00A0'}
                              </td>
                            </tr>
                            <tr>
                              <td className={opsi1GuideClass}>Ke</td>
                              <td className={opsi1GuideClass}>:</td>
                              <td className={opsi2ValueClass}>
                                {slot.ke || '\u00A0'}
                              </td>
                            </tr>
                            <tr>
                              <td className={opsi1GuideClass}>Pada tanggal</td>
                              <td className={opsi1GuideClass}>:</td>
                              <td className={opsi2ValueClass}>
                                {slot.tglBerangkat || '\u00A0'}
                              </td>
                            </tr>
                          </tbody>
                        </table>
                        <div className={`mt-1 text-center ${opsi2ValueClass}`}>
                          <p>{slot.jabatanPejabat || '\u00A0'}</p>
                          <div className="h-12" />
                          <p className="font-bold underline">
                            {slot.namaPejabat || '\u00A0'}
                          </p>
                        </div>
                      </td>
                    </tr>
                  );
                })}

                {/* Bagian V (Label & Penandatangan hanya Opsi 1 Pergi; Tgl Tiba Kembali opsional di Opsi 2 Pulang) */}
                <tr>
                  <td className="w-1/2 p-2.5">
                    <table className="w-full table-fixed visum-inner-table">
                      <tbody>
                        <tr
                          className={
                            visumOption === 'dengan-pejabat'
                              ? 'visum-overprint-guide'
                              : ''
                          }
                        >
                          <td className="w-6">V.</td>
                          <td className="w-28">
                            Tiba di
                            <br />
                            (Tempat Kedudukan)
                          </td>
                          <td className="w-3">:</td>
                          <td>{pkg.tempatBerangkat}</td>
                        </tr>
                        <tr>
                          <td
                            className={
                              visumOption === 'dengan-pejabat'
                                ? 'visum-overprint-guide'
                                : ''
                            }
                          />
                          <td
                            className={
                              visumOption === 'dengan-pejabat'
                                ? 'visum-overprint-guide'
                                : ''
                            }
                          >
                            Pada Tanggal
                          </td>
                          <td
                            className={
                              visumOption === 'dengan-pejabat'
                                ? 'visum-overprint-guide'
                                : ''
                            }
                          >
                            :
                          </td>
                          <td
                            className={
                              visumOption === 'dengan-pejabat' &&
                              activeVisumDraft.bagian5KiriTgl
                                ? ''
                                : 'invisible'
                            }
                          >
                            {activeVisumDraft.bagian5KiriTgl || '\u00A0'}
                          </td>
                        </tr>
                        <tr
                          className={
                            visumOption === 'dengan-pejabat'
                              ? 'visum-overprint-guide'
                              : ''
                          }
                        >
                          <td />
                          <td>Kepala</td>
                          <td>:</td>
                          <td>{activeVisumDraft.bagian5KiriKepala}</td>
                        </tr>
                      </tbody>
                    </table>

                    <div className="h-12" />

                    <table
                      className={`w-full table-fixed visum-inner-table ${
                        visumOption === 'dengan-pejabat'
                          ? 'visum-overprint-guide'
                          : ''
                      }`}
                    >
                      <tbody>
                        <tr>
                          <td className="w-6" />
                          <td className="w-20">Nama</td>
                          <td className="w-3">:</td>
                          <td className="font-bold">
                            {activeVisumDraft.bagian5KiriNama}
                          </td>
                        </tr>
                        <tr>
                          <td />
                          <td>Nip.</td>
                          <td>:</td>
                          <td>{activeVisumDraft.bagian5KiriNip}</td>
                        </tr>
                      </tbody>
                    </table>
                  </td>

                  <td
                    className={`w-1/2 p-2.5 ${
                      visumOption === 'dengan-pejabat'
                        ? 'visum-overprint-guide'
                        : ''
                    }`}
                  >
                    <p className="leading-snug text-justify">
                      Telah diperiksa, dengan keterangan bahwa perjalanan
                      tersebut di atas benar dilakukan atas perintahnya dan
                      semata-mata untuk kepentingan jabatan dalam waktu yang
                      sesingkat-singkatnya.
                    </p>
                    <div className="mt-2 text-center">
                      <p className="leading-snug whitespace-pre-line">
                        {activeVisumDraft.bagian5KananJabatan}
                      </p>
                      <div className="h-12" />
                      <p className="font-bold underline uppercase">
                        {activeVisumDraft.bagian5KananNama}
                      </p>
                      <p>{activeVisumDraft.bagian5KananPangkat}</p>
                      <p>{activeVisumDraft.bagian5KananNip}</p>
                    </div>
                  </td>
                </tr>

                {/* Bagian VI (Hanya Opsi 1 Pergi) */}
                <tr
                  className={
                    visumOption === 'dengan-pejabat'
                      ? 'visum-overprint-guide'
                      : ''
                  }
                >
                  <td colSpan={2} className="p-2">
                    VI. Catatan Lain-lain :
                  </td>
                </tr>

                {/* Bagian VII (Hanya Opsi 1 Pergi) */}
                <tr
                  className={
                    visumOption === 'dengan-pejabat'
                      ? 'visum-overprint-guide'
                      : ''
                  }
                >
                  <td colSpan={2} className="p-2">
                    <p>VII. Perhatian :</p>
                    <p className="mt-0.5 leading-snug">
                      PPK yang menerbitkan SPD, pegawai yang melakukan
                      perjalanan dinas, para pejabat yang mengesahkan tanggal
                      berangkat/tiba, serta bendahara pengeluaran bertanggung
                      jawab berdasarkan peraturan - peraturan Keuangan Negara
                      apabila negara menderita rugi akibat kesalahan, kelalaian,
                      dan kealpaannya.
                    </p>
                  </td>
                </tr>
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
};
