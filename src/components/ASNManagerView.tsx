import React, { useState } from 'react';
import { Search, UserPlus, IdCard, Save } from 'lucide-react';
import { ASNEmployee, TingkatPerjadin } from '../types';

interface ASNManagerViewProps {
  asnDatabase: ASNEmployee[];
  onAddASN: (emp: ASNEmployee) => void;
}

export const ASNManagerView: React.FC<ASNManagerViewProps> = ({
  asnDatabase,
  onAddASN,
}) => {
  const [searchTerm, setSearchTerm] = useState('');
  const [showAddForm, setShowAddForm] = useState(false);

  const [nama, setNama] = useState('');
  const [nip, setNip] = useState('');
  const [pangkat, setPangkat] = useState('');
  const [tingkat, setTingkat] = useState<TingkatPerjadin>('E');
  const [jabatan, setJabatan] = useState('');
  const [npwp, setNpwp] = useState('');
  const [rekening, setRekening] = useState('');

  const filteredASN = asnDatabase.filter((a) => {
    const q = searchTerm.toLowerCase();
    return (
      a.nama.toLowerCase().includes(q) ||
      a.nip.toLowerCase().includes(q) ||
      a.jabatan.toLowerCase().includes(q) ||
      a.rekening.toLowerCase().includes(q)
    );
  });

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!nama.trim() || !nip.trim() || !jabatan.trim() || !rekening.trim()) return;

    const newEmployee: ASNEmployee = {
      no: asnDatabase.length + 1,
      nama: nama.toUpperCase().trim(),
      nip: nip.trim(),
      pangkat: pangkat.trim() || '-',
      jabatan: jabatan.trim(),
      tingkat,
      npwp: npwp.trim() || '-',
      bank: 'BANK NTT CAB. MBAY',
      rekening: rekening.trim(),
    };

    onAddASN(newEmployee);
    setNama('');
    setNip('');
    setPangkat('');
    setTingkat('E');
    setJabatan('');
    setNpwp('');
    setRekening('');
    setShowAddForm(false);
  };

  return (
    <div className="space-y-6">
      <div className="bg-white rounded-2xl p-6 shadow-sm border border-slate-200">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 pb-5 border-b border-slate-200">
          <div>
            <h2 className="text-lg font-extrabold text-[#0F294A]">
              Data Master ASN, Pangkat, NPWP & Rekening Bank NTT
            </h2>
            <p className="text-xs text-slate-500 mt-0.5">
              Database resmi pegawai Dinas Pekerjaan Umum dan Penataan Ruang Kabupaten Nagekeo
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <div className="relative">
              <Search className="w-3.5 h-3.5 absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
              <input
                type="text"
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                placeholder="Cari Nama, NIP, Jabatan, Rekening..."
                className="pl-8 pr-3 py-2 bg-slate-50 border border-slate-200 focus:border-blue-600 rounded-xl text-xs w-64 outline-none"
              />
            </div>

            <button
              type="button"
              onClick={() => setShowAddForm((prev) => !prev)}
              className="px-4 py-2 bg-gradient-to-r from-[#0F294A] to-blue-700 hover:from-blue-900 hover:to-blue-800 text-white text-xs font-bold rounded-xl shadow flex items-center gap-1.5 cursor-pointer"
            >
              <UserPlus className="w-3.5 h-3.5 text-amber-300" />
              <span>Tambah ASN Baru</span>
            </button>
          </div>
        </div>

        {/* Form Tambah ASN (Collapsible) */}
        {showAddForm && (
          <form
            onSubmit={handleSubmit}
            className="my-5 p-5 rounded-2xl bg-blue-50/70 border border-blue-200 space-y-4"
          >
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-bold text-[#0F294A] flex items-center gap-2">
                <IdCard className="w-4 h-4 text-blue-600" />
                <span>Tambah Data Pegawai ASN / PPPK Baru</span>
              </h3>
              <button
                type="button"
                onClick={() => setShowAddForm(false)}
                className="text-xs text-slate-500 hover:text-rose-600 font-bold cursor-pointer"
              >
                Tutup &times;
              </button>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
              <div>
                <label className="block text-[11px] font-bold text-slate-700 mb-1">
                  Nama Lengkap & Gelar *
                </label>
                <input
                  type="text"
                  required
                  value={nama}
                  onChange={(e) => setNama(e.target.value)}
                  placeholder="Contoh: IR. YOHANES, ST"
                  className="w-full px-3 py-2 rounded-lg border border-slate-300 text-xs bg-white outline-none focus:border-blue-600"
                />
              </div>
              <div>
                <label className="block text-[11px] font-bold text-slate-700 mb-1">
                  NIP *
                </label>
                <input
                  type="text"
                  required
                  value={nip}
                  onChange={(e) => setNip(e.target.value)}
                  placeholder="19850101 201001 1 001"
                  className="w-full px-3 py-2 rounded-lg border border-slate-300 text-xs font-mono bg-white outline-none focus:border-blue-600"
                />
              </div>
              <div>
                <label className="block text-[11px] font-bold text-slate-700 mb-1">
                  Pangkat / Golongan
                </label>
                <input
                  type="text"
                  value={pangkat}
                  onChange={(e) => setPangkat(e.target.value)}
                  placeholder="Penata - III/c"
                  className="w-full px-3 py-2 rounded-lg border border-slate-300 text-xs bg-white outline-none focus:border-blue-600"
                />
              </div>
              <div>
                <label className="block text-[11px] font-bold text-slate-700 mb-1">
                  Tingkat Perjadin
                </label>
                <select
                  value={tingkat}
                  onChange={(e) => setTingkat(e.target.value as TingkatPerjadin)}
                  className="w-full px-3 py-2 rounded-lg border border-slate-300 text-xs bg-white outline-none focus:border-blue-600"
                >
                  <option value="C">Tingkat C (Kepala Dinas)</option>
                  <option value="D">Tingkat D (Sekretaris / Kabid)</option>
                  <option value="E">Tingkat E (Gol. III / Pejabat Fungsional)</option>
                  <option value="F">Tingkat F (Gol. II / I / Pelaksana)</option>
                </select>
              </div>
              <div className="sm:col-span-2">
                <label className="block text-[11px] font-bold text-slate-700 mb-1">
                  Jabatan *
                </label>
                <input
                  type="text"
                  required
                  value={jabatan}
                  onChange={(e) => setJabatan(e.target.value)}
                  placeholder="Teknik Pengairan Ahli Muda"
                  className="w-full px-3 py-2 rounded-lg border border-slate-300 text-xs bg-white outline-none focus:border-blue-600"
                />
              </div>
              <div>
                <label className="block text-[11px] font-bold text-slate-700 mb-1">
                  NPWP
                </label>
                <input
                  type="text"
                  value={npwp}
                  onChange={(e) => setNpwp(e.target.value)}
                  placeholder="00.000.000.0-923.000"
                  className="w-full px-3 py-2 rounded-lg border border-slate-300 text-xs font-mono bg-white outline-none focus:border-blue-600"
                />
              </div>
              <div>
                <label className="block text-[11px] font-bold text-slate-700 mb-1">
                  No. Rekening (Bank NTT Cab. Mbay) *
                </label>
                <input
                  type="text"
                  required
                  value={rekening}
                  onChange={(e) => setRekening(e.target.value)}
                  placeholder="040 02.06.00XXXX-X"
                  className="w-full px-3 py-2 rounded-lg border border-slate-300 text-xs font-mono bg-white outline-none focus:border-blue-600"
                />
              </div>
            </div>

            <div className="flex justify-end">
              <button
                type="submit"
                className="px-5 py-2 bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold rounded-xl shadow flex items-center gap-1.5 cursor-pointer"
              >
                <Save className="w-3.5 h-3.5" />
                <span>Simpan ke Master ASN</span>
              </button>
            </div>
          </form>
        )}

        {/* Tabel Master ASN */}
        <div className="overflow-x-auto mt-4">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="bg-[#0F294A] text-white text-[11px] font-bold uppercase tracking-wider">
                <th className="py-3 px-3 text-center">No</th>
                <th className="py-3 px-4">Nama Penerima / ASN</th>
                <th className="py-3 px-4">NIP</th>
                <th className="py-3 px-4">Pangkat / Gol</th>
                <th className="py-3 px-4">Jabatan</th>
                <th className="py-3 px-3 text-center">Tingkat</th>
                <th className="py-3 px-4">NPWP</th>
                <th className="py-3 px-4">Bank & No. Rekening</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-xs">
              {filteredASN.length === 0 ? (
                <tr>
                  <td colSpan={8} className="py-10 text-center text-slate-400">
                    Tidak ditemukan data ASN yang sesuai pencarian.
                  </td>
                </tr>
              ) : (
                filteredASN.map((a) => (
                  <tr key={a.no} className="hover:bg-blue-50/40 transition-colors">
                    <td className="py-3 px-3 text-center font-bold text-slate-500 tabular-nums">
                      {a.no}
                    </td>
                    <td className="py-3 px-4 font-bold text-[#0F294A]">{a.nama}</td>
                    <td className="py-3 px-4 font-mono text-slate-600">{a.nip}</td>
                    <td className="py-3 px-4 text-slate-700">{a.pangkat || '-'}</td>
                    <td className="py-3 px-4 text-slate-700">{a.jabatan || '-'}</td>
                    <td className="py-3 px-3 text-center">
                      <span className="px-2 py-0.5 rounded-md font-extrabold text-[11px] bg-amber-100 text-amber-800 border border-amber-300">
                        {a.tingkat || '-'}
                      </span>
                    </td>
                    <td className="py-3 px-4 font-mono text-slate-600">{a.npwp}</td>
                    <td className="py-3 px-4">
                      <span className="font-mono font-bold text-blue-800 block">
                        {a.rekening}
                      </span>
                      <span className="text-[10px] font-semibold text-emerald-700">
                        {a.bank}
                      </span>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};
