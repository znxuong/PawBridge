import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { api } from './api';
import { useI18n } from './i18n.jsx';
import { RescueMap } from './RescueMap.jsx';
import {
  PRESET_PET_PHOTOS,
  readAndCompressImage,
  validateAdopter,
  validatePet,
  validateRescueReport,
  validateTeam,
} from './validators.js';

const PET_PHOTOS = new Set(['biscuit', 'mochi', 'clover', 'pip', 'peanut', 'pebble']);

function petThumb(pet) {
  if (typeof pet === 'object' && pet !== null) {
    if (pet.imageUrl && pet.imageUrl.trim()) return pet.imageUrl;
    const key = (pet.name || '').toLowerCase();
    return PET_PHOTOS.has(key) ? `/pets/${key}.webp` : '/pets/pet-lineup.webp';
  }
  const key = (pet || '').toLowerCase();
  return PET_PHOTOS.has(key) ? `/pets/${key}.webp` : '/pets/pet-lineup.webp';
}

const STATUS_BADGE = {
  AVAILABLE: 'badge-green',
  RESERVED: 'badge-amber',
  ADOPTED: 'badge-blue',
  REPORTED: 'badge-amber',
  RESCUED: 'badge-green',
  IN_PROGRESS: 'badge-amber',
  COMPLETED: 'badge-green',
  PENDING: 'badge-amber',
  APPROVED: 'badge-blue',
  REJECTED: 'badge-red',
  CANCELLED: 'badge-gray',
};

// Crisp Lucide-style inline SVG icons (no emojis per UI/UX Pro Max checklist)
function Icon({ name, size = 18 }) {
  const props = { width: size, height: size, viewBox: '0 0 24 24', fill: 'none', stroke: 'currentColor', strokeWidth: 1.9, strokeLinecap: 'round', strokeLinejoin: 'round', 'aria-hidden': true };
  switch (name) {
    case 'dashboard': return <svg {...props}><rect x="3" y="3" width="7" height="9" rx="1.5" /><rect x="14" y="3" width="7" height="5" rx="1.5" /><rect x="14" y="12" width="7" height="9" rx="1.5" /><rect x="3" y="16" width="7" height="5" rx="1.5" /></svg>;
    case 'server': return <svg {...props}><rect x="2" y="3" width="20" height="8" rx="2" /><rect x="2" y="13" width="20" height="8" rx="2" /><line x1="6" y1="7" x2="6.01" y2="7" /><line x1="6" y1="17" x2="6.01" y2="17" /></svg>;
    case 'map': return <svg {...props}><polygon points="3 6 9 3 15 6 21 3 21 18 15 21 9 18 3 21" /><line x1="9" y1="3" x2="9" y2="18" /><line x1="15" y1="6" x2="15" y2="21" /></svg>;
    case 'paw': return <svg {...props}><circle cx="11" cy="4" r="2" /><circle cx="18" cy="8" r="2" /><circle cx="20" cy="16" r="2" /><path d="M9 10a5 5 0 0 1 5 5v3.5a3.5 3.5 0 0 1-6.84 1.045Q6.52 17.48 4.46 16.84A3.5 3.5 0 0 1 5.5 10Z" /></svg>;
    case 'shield': return <svg {...props}><path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z" /><path d="M12 8v4" /><path d="M12 16h.01" /></svg>;
    case 'users': return <svg {...props}><path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2" /><circle cx="9" cy="7" r="4" /><path d="M22 21v-2a4 4 0 0 0-3-3.87" /><path d="M16 3.13a4 4 0 0 1 0 7.75" /></svg>;
    case 'bell': return <svg {...props}><path d="M6 8a6 6 0 0 1 12 0c0 7 3 9 3 9H3s3-2 3-9" /><path d="M10.3 21a1.94 1.94 0 0 0 3.4 0" /></svg>;
    case 'refresh': return <svg {...props}><path d="M21 12a9 9 0 0 0-9-9 9.75 9.75 0 0 0-6.74 2.74L3 8" /><path d="M3 3v5h5" /><path d="M3 12a9 9 0 0 0 9 9 9.75 9.75 0 0 0 6.74-2.74L21 16" /><path d="M16 16h5v5" /></svg>;
    case 'search': return <svg {...props}><circle cx="11" cy="11" r="8" /><line x1="21" y1="21" x2="16.65" y2="16.65" /></svg>;
    case 'pin': return <svg {...props}><path d="M20 10c0 6-8 12-8 12s-8-6-8-12a8 8 0 0 1 16 0Z" /><circle cx="12" cy="10" r="3" /></svg>;
    case 'menu': return <svg {...props}><line x1="4" y1="6" x2="20" y2="6" /><line x1="4" y1="12" x2="20" y2="12" /><line x1="4" y1="18" x2="20" y2="18" /></svg>;
    case 'heart': return <svg {...props}><path d="M19 14c1.49-1.46 3-3.21 3-5.5A5.5 5.5 0 0 0 16.5 3c-1.76 0-3 .5-4.5 2-1.5-1.5-2.74-2-4.5-2A5.5 5.5 0 0 0 2 8.5c0 2.3 1.5 4.05 3 5.5l7 7Z" /></svg>;
    default: return null;
  }
}

export function AdminDashboard({ signOut }) {
  const { lang, setLang, t } = useI18n();
  const isVi = lang === 'vi';

  const [tab, setTab] = useState('dashboard');
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [loading, setLoading] = useState(true);
  const [lastSync, setLastSync] = useState('');
  const [banner, setBanner] = useState(null);

  const [pets, setPets] = useState([]);
  const [species, setSpecies] = useState([]);
  const [breeds, setBreeds] = useState([]);
  const [reports, setReports] = useState([]);
  const [teams, setTeams] = useState([]);
  const [cases, setCases] = useState([]);
  const [adopters, setAdopters] = useState([]);
  const [requests, setRequests] = useState([]);
  const [handovers, setHandovers] = useState([]);
  const [notifications, setNotifications] = useState([]);

  const [pickedLoc, setPickedLoc] = useState(null);
  const [focusReportId, setFocusReportId] = useState(null);
  const [mapLocInput, setMapLocInput] = useState('');

  const [petFilter, setPetFilter] = useState('ALL');
  const [petSearch, setPetSearch] = useState('');
  const [healthPetId, setHealthPetId] = useState(null);
  const [healthList, setHealthList] = useState([]);

  // Controlled CRUD forms (Add & Edit)
  const emptyPetForm = { id: null, name: '', speciesId: '', breedId: '', description: '', imageUrl: '/pets/biscuit.webp' };
  const [petForm, setPetForm] = useState(emptyPetForm);
  const [teamForm, setTeamForm] = useState({ id: null, name: '', contact: '' });
  const [adopterForm, setAdopterForm] = useState({ id: null, fullName: '', email: '', phone: '', address: '' });

  // Custom modal dialogs (replaces native browser confirm/prompt)
  const [confirmDialog, setConfirmDialog] = useState(null);
  const [completeModal, setCompleteModal] = useState(null);

  const showMsg = (type, text) => {
    setBanner({ type, text });
    setTimeout(() => setBanner(curr => (curr?.text === text ? null : curr)), 5000);
  };

  const loadAll = useCallback(async () => {
    setLoading(true);
    const tasks = [
      api.getAllPets().then(setPets).catch(() => {}),
      api.getSpecies().then(setSpecies).catch(() => {}),
      api.getBreeds().then(setBreeds).catch(() => {}),
      api.getRescueReports().then(setReports).catch(() => {}),
      api.getRescueTeams().then(setTeams).catch(() => {}),
      api.getRescueCases().then(setCases).catch(() => {}),
      api.getAdopters().then(setAdopters).catch(() => {}),
      api.getAdoptionRequests().then(setRequests).catch(() => {}),
      api.getHandovers().then(setHandovers).catch(() => {}),
      api.getNotifications().then(setNotifications).catch(() => {}),
    ];
    await Promise.allSettled(tasks);
    setLastSync(new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' }));
    setLoading(false);
  }, []);

  useEffect(() => {
    loadAll();
  }, [loadAll]);

  const speciesMap = useMemo(() => new Map(species.map(s => [s.id, s.name])), [species]);
  const breedMap = useMemo(() => new Map(breeds.map(b => [b.id, b.name])), [breeds]);
  const petMap = useMemo(() => new Map(pets.map(p => [p.id, p])), [pets]);
  const adopterMap = useMemo(() => new Map(adopters.map(a => [a.id, a])), [adopters]);
  const teamMap = useMemo(() => new Map(teams.map(tm => [tm.id, tm])), [teams]);
  const reportMap = useMemo(() => new Map(reports.map(r => [r.id, r])), [reports]);
  const handoverByRequest = useMemo(() => new Map(handovers.map(h => [h.requestId, h])), [handovers]);

  const filteredPets = useMemo(() => {
    const q = petSearch.trim().toLowerCase();
    return pets.filter(p => {
      if (petFilter !== 'ALL' && p.status !== petFilter) return false;
      if (!q) return true;
      const sp = (speciesMap.get(p.speciesId) || '').toLowerCase();
      const br = (breedMap.get(p.breedId) || '').toLowerCase();
      return p.name.toLowerCase().includes(q) || sp.includes(q) || br.includes(q);
    });
  }, [pets, petFilter, petSearch, speciesMap, breedMap]);

  const availableCount = pets.filter(p => p.status === 'AVAILABLE').length;
  const reservedCount = pets.filter(p => p.status === 'RESERVED').length;
  const adoptedCount = pets.filter(p => p.status === 'ADOPTED').length;
  const openReportCount = reports.filter(r => r.status !== 'RESCUED').length;
  const pendingReqCount = requests.filter(r => r.status === 'PENDING').length;

  const speciesBreakdown = useMemo(() => {
    const counts = new Map();
    pets.forEach(p => {
      const name = speciesMap.get(p.speciesId) || 'Other';
      counts.set(name, (counts.get(name) || 0) + 1);
    });
    const maxVal = Math.max(1, ...counts.values());
    return [...counts.entries()]
      .sort((a, b) => b[1] - a[1])
      .map(([name, count]) => ({
        name,
        label: t.speciesNames[name.toLowerCase()] || name,
        count,
        pct: Math.round((count / maxVal) * 100),
      }));
  }, [pets, speciesMap, t]);

  const navItems = [
    { id: 'dashboard', label: isVi ? 'Tổng quan (Dashboard)' : 'Dashboard Overview', icon: 'dashboard', count: null },
    { id: 'map', label: t.tabMap, icon: 'map', count: reports.length },
    { id: 'pets', label: t.tabPets, icon: 'paw', count: pets.length },
    { id: 'rescues', label: t.tabRescues, icon: 'shield', count: teams.length },
    { id: 'users', label: t.tabUsers, icon: 'users', count: requests.length },
  ];

  // --- Action Handlers ---
  async function handleMapReportSubmit(event) {
    event.preventDefault();
    const fd = new FormData(event.currentTarget);
    const locationText = (fd.get('location') || '').trim();
    const description = (fd.get('description') || '').trim();
    const initialCondition = (fd.get('initialCondition') || '').trim();
    const err = validateRescueReport({ description, location: locationText }, isVi);
    if (err) {
      showMsg('err', err);
      return;
    }
    try {
      const created = await api.createRescueReport({ description, location: locationText, initialCondition });
      event.currentTarget.reset();
      setPickedLoc(null);
      setMapLocInput('');
      showMsg('ok', isVi ? `Đã tạo báo cáo cứu hộ #${created.id} và ghim lên bản đồ.` : `Created rescue report #${created.id} and pinned on map.`);
      await loadAll();
      setFocusReportId(created.id);
    } catch (e) {
      showMsg('err', e.message);
    }
  }

  function handleDeleteReport(id) {
    setConfirmDialog({
      title: isVi ? 'Xác nhận xóa báo cáo cứu hộ' : 'Delete Rescue Report',
      message: isVi ? `Bạn có chắc muốn xóa báo cáo cứu hộ #${id}? Thao tác này không thể hoàn tác.` : `Are you sure you want to delete rescue report #${id}? This cannot be undone.`,
      confirmLabel: isVi ? 'Xóa báo cáo' : 'Delete Report',
      onConfirm: async () => {
        try {
          await api.deleteRescueReport(id);
          showMsg('ok', isVi ? `Đã xóa báo cáo cứu hộ #${id}.` : `Deleted rescue report #${id}.`);
          loadAll();
        } catch (e) {
          showMsg('err', e.message);
        }
      },
    });
  }

  async function handlePetPhotoFile(event) {
    const file = event.target.files?.[0];
    if (!file) return;
    try {
      const dataUrl = await readAndCompressImage(file, isVi);
      setPetForm(prev => ({ ...prev, imageUrl: dataUrl }));
      showMsg('ok', isVi ? 'Đã tải ảnh thú nuôi lên biểu mẫu.' : 'Loaded pet photo into form.');
    } catch (e) {
      showMsg('err', e.message);
    } finally {
      event.target.value = '';
    }
  }

  async function handleSavePet(event) {
    event.preventDefault();
    const err = validatePet(petForm, isVi);
    if (err) {
      showMsg('err', err);
      return;
    }
    const payload = {
      name: petForm.name.trim(),
      speciesId: petForm.speciesId ? Number(petForm.speciesId) : null,
      breedId: petForm.breedId ? Number(petForm.breedId) : null,
      description: petForm.description.trim(),
      imageUrl: petForm.imageUrl.trim() || null,
      rescueReportId: null,
    };
    try {
      if (petForm.id) {
        await api.updatePet(petForm.id, payload);
        showMsg('ok', isVi ? `Đã cập nhật thú nuôi #${petForm.id}.` : `Updated pet #${petForm.id}.`);
      } else {
        await api.createPet(payload);
        showMsg('ok', isVi ? 'Đã thêm hồ sơ thú nuôi mới.' : 'Added new pet profile.');
      }
      setPetForm(emptyPetForm);
      loadAll();
    } catch (e) {
      showMsg('err', e.message);
    }
  }

  function startEditPet(pet) {
    setPetForm({
      id: pet.id,
      name: pet.name || '',
      speciesId: pet.speciesId ? String(pet.speciesId) : '',
      breedId: pet.breedId ? String(pet.breedId) : '',
      description: pet.description || '',
      imageUrl: petThumb(pet),
    });
    document.getElementById('pet-form-card')?.scrollIntoView({ behavior: 'smooth', block: 'center' });
  }

  function handleDeletePet(pet) {
    setConfirmDialog({
      title: isVi ? 'Xác nhận xóa thú nuôi' : 'Delete Pet Profile',
      message: isVi ? `Bạn có chắc muốn xóa hồ sơ thú nuôi "${pet.name}" (#${pet.id}) khỏi hệ thống?` : `Are you sure you want to delete pet "${pet.name}" (#${pet.id})?`,
      confirmLabel: isVi ? 'Xóa thú nuôi' : 'Delete Pet',
      onConfirm: async () => {
        try {
          await api.deletePet(pet.id);
          if (petForm.id === pet.id) setPetForm(emptyPetForm);
          showMsg('ok', isVi ? `Đã xóa thú nuôi "${pet.name}".` : `Deleted pet "${pet.name}".`);
          loadAll();
        } catch (e) {
          showMsg('err', e.message);
        }
      },
    });
  }

  async function handleCreateSpecies(event) {
    event.preventDefault();
    const fd = new FormData(event.currentTarget);
    const name = (fd.get('name') || '').trim();
    if (name.length < 2) {
      showMsg('err', isVi ? 'Tên loài phải ít nhất 2 ký tự.' : 'Species name must be at least 2 characters.');
      return;
    }
    try {
      await api.createSpecies(name);
      event.currentTarget.reset();
      showMsg('ok', isVi ? 'Đã thêm loài mới.' : 'Added new species.');
      loadAll();
    } catch (e) {
      showMsg('err', e.message);
    }
  }

  async function handleCreateBreed(event) {
    event.preventDefault();
    const fd = new FormData(event.currentTarget);
    const name = (fd.get('name') || '').trim();
    if (name.length < 2) {
      showMsg('err', isVi ? 'Tên giống phải ít nhất 2 ký tự.' : 'Breed name must be at least 2 characters.');
      return;
    }
    try {
      await api.createBreed({ name, speciesId: Number(fd.get('speciesId')) });
      event.currentTarget.reset();
      showMsg('ok', isVi ? 'Đã thêm giống mới.' : 'Added new breed.');
      loadAll();
    } catch (e) {
      showMsg('err', e.message);
    }
  }

  async function handlePetStatus(id, status) {
    try {
      await api.updatePetStatus(id, status);
      showMsg('ok', isVi ? `Đã chuyển thú nuôi #${id} sang ${status}.` : `Updated pet #${id} to ${status}.`);
      loadAll();
    } catch (e) {
      showMsg('err', e.message);
    }
  }

  async function openHealth(petId) {
    setHealthPetId(petId);
    try {
      const rows = await api.getPetHealthRecords(petId);
      setHealthList(rows);
    } catch {
      setHealthList([]);
    }
  }

  async function handleAddHealth(event) {
    event.preventDefault();
    const fd = new FormData(event.currentTarget);
    const details = (fd.get('details') || '').trim();
    if (details.length < 3) {
      showMsg('err', isVi ? 'Nội dung hồ sơ sức khỏe phải ít nhất 3 ký tự.' : 'Health details must be at least 3 characters.');
      return;
    }
    try {
      await api.addPetHealthRecord(healthPetId, details);
      event.currentTarget.reset();
      const rows = await api.getPetHealthRecords(healthPetId);
      setHealthList(rows);
      showMsg('ok', isVi ? 'Đã thêm hồ sơ sức khỏe.' : 'Added health record.');
    } catch (e) {
      showMsg('err', e.message);
    }
  }

  async function handleSaveTeam(event) {
    event.preventDefault();
    const err = validateTeam(teamForm, isVi);
    if (err) {
      showMsg('err', err);
      return;
    }
    const payload = { name: teamForm.name.trim(), contact: teamForm.contact.trim() };
    try {
      if (teamForm.id) {
        await api.updateRescueTeam(teamForm.id, payload);
        showMsg('ok', isVi ? `Đã cập nhật đội cứu hộ #${teamForm.id}.` : `Updated rescue team #${teamForm.id}.`);
      } else {
        await api.createRescueTeam(payload);
        showMsg('ok', isVi ? 'Đã thêm đội cứu hộ mới.' : 'Added new rescue team.');
      }
      setTeamForm({ id: null, name: '', contact: '' });
      loadAll();
    } catch (e) {
      showMsg('err', e.message);
    }
  }

  function handleDeleteTeam(tm) {
    setConfirmDialog({
      title: isVi ? 'Xác nhận xóa đội cứu hộ' : 'Delete Rescue Team',
      message: isVi ? `Bạn có chắc muốn xóa đội cứu hộ "${tm.name}" (#${tm.id})?` : `Are you sure you want to delete rescue team "${tm.name}" (#${tm.id})?`,
      confirmLabel: isVi ? 'Xóa đội' : 'Delete Team',
      onConfirm: async () => {
        try {
          await api.deleteRescueTeam(tm.id);
          if (teamForm.id === tm.id) setTeamForm({ id: null, name: '', contact: '' });
          showMsg('ok', isVi ? `Đã xóa đội cứu hộ "${tm.name}".` : `Deleted team "${tm.name}".`);
          loadAll();
        } catch (e) {
          showMsg('err', e.message);
        }
      },
    });
  }

  async function handleSaveAdopter(event) {
    event.preventDefault();
    const err = validateAdopter(adopterForm, isVi);
    if (err) {
      showMsg('err', err);
      return;
    }
    const payload = {
      fullName: adopterForm.fullName.trim(),
      email: adopterForm.email.trim(),
      phone: adopterForm.phone.trim(),
      address: adopterForm.address.trim() || null,
    };
    try {
      if (adopterForm.id) {
        await api.updateAdopter(adopterForm.id, payload);
        showMsg('ok', isVi ? `Đã cập nhật người dùng #${adopterForm.id}.` : `Updated adopter #${adopterForm.id}.`);
      } else {
        await api.createAdopter(payload);
        showMsg('ok', isVi ? 'Đã thêm người dùng mới.' : 'Added new adopter.');
      }
      setAdopterForm({ id: null, fullName: '', email: '', phone: '', address: '' });
      loadAll();
    } catch (e) {
      showMsg('err', e.message);
    }
  }

  function handleDeleteAdopter(ad) {
    setConfirmDialog({
      title: isVi ? 'Xác nhận xóa người dùng' : 'Delete Adopter',
      message: isVi ? `Bạn có chắc muốn xóa người dùng "${ad.fullName}" (#${ad.id})?` : `Are you sure you want to delete adopter "${ad.fullName}" (#${ad.id})?`,
      confirmLabel: isVi ? 'Xóa người dùng' : 'Delete Adopter',
      onConfirm: async () => {
        try {
          await api.deleteAdopter(ad.id);
          if (adopterForm.id === ad.id) setAdopterForm({ id: null, fullName: '', email: '', phone: '', address: '' });
          showMsg('ok', isVi ? `Đã xóa người dùng "${ad.fullName}".` : `Deleted adopter "${ad.fullName}".`);
          loadAll();
        } catch (e) {
          showMsg('err', e.message);
        }
      },
    });
  }

  async function handleCreateCase(event) {
    event.preventDefault();
    const fd = new FormData(event.currentTarget);
    try {
      await api.createRescueCase({ reportId: Number(fd.get('reportId')), teamId: Number(fd.get('teamId')) });
      event.currentTarget.reset();
      showMsg('ok', isVi ? 'Đã phân công đội tiếp nhận ca cứu hộ.' : 'Assigned rescue case to team.');
      loadAll();
    } catch (err) {
      showMsg('err', err.message);
    }
  }

  function handleCompleteCase(caseId) {
    setCompleteModal({
      caseId,
      petName: '',
      speciesId: species[0]?.id ? String(species[0].id) : '',
    });
  }

  async function submitCompleteCase(event) {
    event.preventDefault();
    if (!completeModal) return;
    const name = completeModal.petName.trim();
    if (name.length < 2) {
      showMsg('err', isVi ? 'Tên thú nuôi phải ít nhất 2 ký tự.' : 'Pet name must be at least 2 characters.');
      return;
    }
    const spId = completeModal.speciesId ? Number(completeModal.speciesId) : null;
    const defaultBreed = breeds.find(b => b.speciesId === spId)?.id || null;
    try {
      await api.completeRescueCase(completeModal.caseId, { name, speciesId: spId, breedId: defaultBreed });
      showMsg('ok', isVi ? `Hoàn tất ca #${completeModal.caseId} và đã tạo hồ sơ "${name}" bên Pet Service!` : `Completed case #${completeModal.caseId} and created "${name}" in Pet Service!`);
      setCompleteModal(null);
      loadAll();
    } catch (err) {
      showMsg('err', err.message);
    }
  }

  async function handleReviewRequest(id, decision) {
    const comment = decision === 'APPROVED' ? 'Approved by shelter staff' : 'Not eligible';
    try {
      await api.reviewAdoptionRequest(id, { decision, comment });
      showMsg('ok', isVi ? `Đơn #${id} đã cập nhật: ${decision}.` : `Request #${id} updated: ${decision}.`);
      loadAll();
    } catch (err) {
      showMsg('err', err.message);
    }
  }

  async function handleScheduleHandover(requestId) {
    const defaultDate = new Date(Date.now() + 86400000).toISOString().slice(0, 19);
    try {
      await api.scheduleHandover(requestId, defaultDate);
      showMsg('ok', isVi ? `Đã lên lịch bàn giao cho đơn #${requestId}.` : `Scheduled handover for request #${requestId}.`);
      loadAll();
    } catch (err) {
      showMsg('err', err.message);
    }
  }

  async function handleCompleteHandover(handoverId) {
    try {
      await api.completeHandover(handoverId);
      showMsg('ok', isVi ? `Hoàn tất bàn giao #${handoverId} — thú nuôi đã chuyển ADOPTED.` : `Completed handover #${handoverId} — pet marked ADOPTED.`);
      loadAll();
    } catch (err) {
      showMsg('err', err.message);
    }
  }

  async function handleCancelRequest(id) {
    try {
      await api.cancelAdoptionRequest(id);
      showMsg('ok', isVi ? `Đã hủy đơn #${id}.` : `Cancelled request #${id}.`);
      loadAll();
    } catch (err) {
      showMsg('err', err.message);
    }
  }

  return (
    <div className="admin-shell">
      <div className={sidebarOpen ? 'adm-backdrop is-open' : 'adm-backdrop'} onClick={() => setSidebarOpen(false)} />

      {/* FIXED OPERATIONS SIDEBAR */}
      <aside className={sidebarOpen ? 'adm-sidebar is-open' : 'adm-sidebar'} aria-label="Admin sidebar">
        <a href="/" className="adm-brand">
          <span className="adm-brand-mark"><Icon name="paw" size={18} /></span>
          <span className="adm-brand-text">
            <strong>PawBridge</strong>
            <span>{isVi ? 'Bảng điều khiển trạm' : 'Shelter Ops Console'}</span>
          </span>
        </a>

        <nav className="adm-nav-group">
          <div className="adm-nav-label">{isVi ? 'Điều phối chính' : 'Operations'}</div>
          {navItems.map(item => (
            <button
              key={item.id}
              type="button"
              className={tab === item.id ? 'adm-nav-btn is-active' : 'adm-nav-btn'}
              onClick={() => { setTab(item.id); setSidebarOpen(false); }}
            >
              <span className="adm-nav-btn-left">
                <Icon name={item.icon} size={17} />
                <span>{item.label}</span>
              </span>
              {item.count !== null ? <span className="adm-nav-pill">{item.count}</span> : null}
            </button>
          ))}
        </nav>

        <div className="adm-sidebar-footer">
          <div className="adm-telemetry">
            <div className="adm-telemetry-row">
              <span className="adm-live-dot" />
              <span>{isVi ? 'Microservices kết nối' : 'Microservices Online'}</span>
            </div>
            <div style={{ marginTop: 4 }}>
              {isVi ? 'Đồng bộ:' : 'Synced:'} {lastSync || '—'}
            </div>
          </div>
          <div className="adm-sidebar-links">
            <a className="adm-sidebar-link" href="/">{t.ctaBackHome}</a>
            <a className="adm-sidebar-link" href="/adopt/">{t.navAdopt}</a>
            <button className="adm-sidebar-link" type="button" onClick={signOut}>{isVi ? 'Đăng xuất' : 'Sign out'}</button>
          </div>
        </div>
      </aside>

      {/* MAIN WORKSPACE */}
      <div className="adm-main">
        <header className="adm-topbar">
          <div className="adm-topbar-left">
            <button type="button" className="adm-mobile-trigger" aria-label="Menu" onClick={() => setSidebarOpen(o => !o)}>
              <Icon name="menu" size={18} />
            </button>
            <div>
              <div className="adm-page-title">{t.adminTitle}</div>
              <div className="adm-page-sub">{navItems.find(n => n.id === tab)?.label} · PawBridge Microservices</div>
            </div>
          </div>

          <div className="adm-topbar-right">
            <div className="lang-switch" role="group" aria-label="Language switcher">
              <button type="button" className={lang === 'vi' ? 'is-active' : ''} aria-pressed={lang === 'vi'} onClick={() => setLang('vi')}>VI</button>
              <button type="button" className={lang === 'en' ? 'is-active' : ''} aria-pressed={lang === 'en'} onClick={() => setLang('en')}>EN</button>
            </div>
            <button type="button" className="adm-btn" onClick={loadAll} disabled={loading}>
              <Icon name="refresh" size={15} />
              <span>{loading ? t.adminLoading : t.adminRefresh}</span>
            </button>
          </div>
        </header>

        <main className="adm-content">
          {banner ? (
            <div className={banner.type === 'ok' ? 'adm-toast is-ok' : 'adm-toast is-err'} role="status">
              <span>{banner.text}</span>
              <button type="button" className="adm-btn adm-btn-xs" onClick={() => setBanner(null)}>×</button>
            </div>
          ) : null}

          {/* KPI STRIP */}
          <section className="adm-kpi-grid" aria-label="Key metrics">
            <div className="adm-kpi">
              <div>
                <div className="adm-kpi-label">{t.kpiPets}</div>
                <div className="adm-kpi-value">{pets.length}</div>
                <div className="adm-kpi-meta">{t.kpiPetsSub(availableCount)}</div>
              </div>
              <div className="adm-kpi-icon icon-espresso"><Icon name="paw" size={19} /></div>
            </div>
            <div className="adm-kpi">
              <div>
                <div className="adm-kpi-label">{t.kpiRescues}</div>
                <div className="adm-kpi-value">{reports.length}</div>
                <div className="adm-kpi-meta">{t.kpiRescuesSub(openReportCount, teams.length)}</div>
              </div>
              <div className="adm-kpi-icon icon-amber"><Icon name="shield" size={19} /></div>
            </div>
            <div className="adm-kpi">
              <div>
                <div className="adm-kpi-label">{t.kpiUsers}</div>
                <div className="adm-kpi-value">{adopters.length}</div>
                <div className="adm-kpi-meta">{t.kpiUsersSub(requests.length, pendingReqCount)}</div>
              </div>
              <div className="adm-kpi-icon icon-blue"><Icon name="users" size={19} /></div>
            </div>
            <div className="adm-kpi">
              <div>
                <div className="adm-kpi-label">{t.kpiNotif}</div>
                <div className="adm-kpi-value">{notifications.length}</div>
                <div className="adm-kpi-meta">{t.kpiNotifSub}</div>
              </div>
              <div className="adm-kpi-icon icon-emerald"><Icon name="bell" size={19} /></div>
            </div>
          </section>

          {/* TAB CONTENT PANEL */}
          <div key={tab} className="adm-tab-panel">
          {tab === 'dashboard' ? (
            <>
              <div className="dash-grid-top">
                <div className="adm-card">
                  <div className="adm-card-header">
                    <h2 className="adm-card-title"><Icon name="paw" size={18} /><span>{isVi ? 'Phân bổ thú nuôi theo loài' : 'Pets by Species'}</span></h2>
                    <span style={{ fontSize: '0.78rem', color: 'var(--adm-text-muted)' }}>{pets.length} {isVi ? 'hồ sơ' : 'profiles'}</span>
                  </div>
                  <div className="dash-bars">
                    {speciesBreakdown.length === 0 ? <div className="adm-empty">{isVi ? 'Chưa có dữ liệu.' : 'No data yet.'}</div> : null}
                    {speciesBreakdown.map(item => (
                      <div key={item.name} className="dash-bar-row">
                        <div className="dash-bar-head">
                          <span>{item.label}</span>
                          <span>{item.count} ({pets.length ? Math.round((item.count / pets.length) * 100) : 0}%)</span>
                        </div>
                        <div className="dash-bar-track">
                          <div className="dash-bar-fill" style={{ width: `${item.pct}%` }} />
                        </div>
                      </div>
                    ))}
                  </div>
                </div>

                <div className="adm-card">
                  <div className="adm-card-header">
                    <h2 className="adm-card-title"><Icon name="dashboard" size={18} /><span>{isVi ? 'Tỷ lệ trạng thái nhận nuôi' : 'Adoption Status Breakdown'}</span></h2>
                  </div>
                  {(() => {
                    const total = Math.max(1, pets.length);
                    const circ = 2 * Math.PI * 58;
                    const segAvail = (availableCount / total) * circ;
                    const segRes = (reservedCount / total) * circ;
                    const segAdopt = (adoptedCount / total) * circ;
                    return (
                      <div className="dash-donut-wrap">
                        <div className="dash-donut">
                          <svg viewBox="0 0 140 140" aria-label="Pet status chart">
                            <circle cx="70" cy="70" r="58" fill="none" stroke="#efe7e1" strokeWidth="16" />
                            <circle cx="70" cy="70" r="58" fill="none" stroke="#15803d" strokeWidth="16"
                              strokeDasharray={`${segAvail} ${circ}`} strokeDashoffset="0" />
                            <circle cx="70" cy="70" r="58" fill="none" stroke="#d97706" strokeWidth="16"
                              strokeDasharray={`${segRes} ${circ}`} strokeDashoffset={-segAvail} />
                            <circle cx="70" cy="70" r="58" fill="none" stroke="#1d4ed8" strokeWidth="16"
                              strokeDasharray={`${segAdopt} ${circ}`} strokeDashoffset={-(segAvail + segRes)} />
                          </svg>
                          <div className="dash-donut-center">
                            <strong>{pets.length}</strong>
                            <span>{isVi ? 'Tổng số bé' : 'Total pets'}</span>
                          </div>
                        </div>
                        <div className="dash-donut-legend">
                          <div className="dash-legend-row">
                            <span className="dash-legend-left"><i className="map-legend-dot" style={{ background: '#15803d', margin: 0 }} />{isVi ? 'Đang tìm nhà' : 'Available'}</span>
                            <strong>{availableCount}</strong>
                          </div>
                          <div className="dash-legend-row">
                            <span className="dash-legend-left"><i className="map-legend-dot" style={{ background: '#d97706', margin: 0 }} />{isVi ? 'Đã giữ chỗ' : 'Reserved'}</span>
                            <strong>{reservedCount}</strong>
                          </div>
                          <div className="dash-legend-row">
                            <span className="dash-legend-left"><i className="map-legend-dot" style={{ background: '#1d4ed8', margin: 0 }} />{isVi ? 'Đã nhận nuôi' : 'Adopted'}</span>
                            <strong>{adoptedCount}</strong>
                          </div>
                        </div>
                      </div>
                    );
                  })()}
                </div>
              </div>

              <div className="dash-grid-bottom">
                <div className="adm-card">
                  <div className="adm-card-header">
                    <h2 className="adm-card-title"><Icon name="server" size={18} /><span>{isVi ? 'Tình trạng Microservices' : 'Microservices Status'}</span></h2>
                    <span className="adm-badge badge-green">Eureka Discovery</span>
                  </div>
                  <div className="dash-service-list">
                    {[
                      { name: 'eureka-server', port: '8761', desc: isVi ? 'Service Discovery & Heartbeat' : 'Service Registry & Heartbeat' },
                      { name: 'pet-service', port: '8082', desc: isVi ? `${pets.length} thú nuôi · ${species.length} loài` : `${pets.length} pets · ${species.length} species` },
                      { name: 'rescue-service', port: '8081', desc: isVi ? `${reports.length} báo cáo · OpenFeign` : `${reports.length} reports · OpenFeign` },
                      { name: 'adoption-service', port: '8083', desc: isVi ? `${requests.length} đơn · OpenFeign + AMQP` : `${requests.length} requests · OpenFeign + AMQP` },
                      { name: 'notification-service', port: '8084', desc: isVi ? `${notifications.length} sự kiện đã xử lý` : `${notifications.length} events processed` },
                    ].map(svc => (
                      <div key={svc.name} className="dash-service-item">
                        <div className="dash-service-left">
                          <span className="adm-live-dot" />
                          <div>
                            <strong>{svc.name}</strong>
                            <span>{svc.desc}</span>
                          </div>
                        </div>
                        <span className="adm-id">:{svc.port}</span>
                      </div>
                    ))}
                  </div>
                </div>

                <div className="adm-card">
                  <div className="adm-card-header">
                    <h2 className="adm-card-title"><span>{isVi ? 'Thao tác nhanh & Hồ sơ mới nhất' : 'Quick Actions & Recent Pets'}</span></h2>
                  </div>
                  <div className="dash-quick-grid">
                    <button type="button" className="dash-quick-btn" onClick={() => setTab('map')}>
                      <Icon name="map" size={17} /><span>{isVi ? 'Mở Bản đồ cứu hộ' : 'Open Rescue Map'}</span>
                    </button>
                    <button type="button" className="dash-quick-btn" onClick={() => setTab('pets')}>
                      <Icon name="paw" size={17} /><span>{isVi ? 'Thêm / Quản lý thú nuôi' : 'Manage Pets'}</span>
                    </button>
                    <button type="button" className="dash-quick-btn" onClick={() => setTab('rescues')}>
                      <Icon name="shield" size={17} /><span>{isVi ? 'Điều phối đội cứu hộ' : 'Dispatch Rescue Team'}</span>
                    </button>
                    <button type="button" className="dash-quick-btn" onClick={() => setTab('users')}>
                      <Icon name="users" size={17} /><span>{isVi ? 'Duyệt đơn nhận nuôi' : 'Review Applications'}</span>
                    </button>
                  </div>
                  <div style={{ fontSize: '0.78rem', fontWeight: 700, color: 'var(--adm-text-muted)', textTransform: 'uppercase', letterSpacing: '0.05em', marginBottom: 8 }}>
                    {isVi ? 'Thú nuôi sẵn sàng nhận nuôi' : 'Available Pets'}
                  </div>
                  <div className="dash-recent-pets">
                    {pets.slice(0, 6).map(p => (
                      <div key={p.id} className="dash-mini-pet">
                        <img className="adm-pet-thumb" src={petThumb(p)} alt="" loading="lazy" />
                        <div style={{ minWidth: 0 }}>
                          <strong>{p.name}</strong>
                          <span>{t.speciesNames[(speciesMap.get(p.speciesId) || '').toLowerCase()] || speciesMap.get(p.speciesId) || '—'}</span>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            </>
          ) : null}
          {tab === 'map' ? (
            <div className="adm-split">
              <div className="adm-card">
                <div className="adm-card-header">
                  <h2 className="adm-card-title"><Icon name="map" size={18} /><span>{t.mapTitle}</span></h2>
                  <span style={{ fontSize: '0.8rem', color: 'var(--adm-text-muted)' }}>{t.mapHint}</span>
                </div>
                <RescueMap
                  reports={reports}
                  selectedCoords={pickedLoc}
                  focusReportId={focusReportId}
                  height="470px"
                  onPickLocation={loc => {
                    setPickedLoc(loc);
                    setMapLocInput(`TP.HCM (${loc.formatted})`);
                  }}
                />
                <div className="map-legend">
                  <span><i className="map-legend-dot" style={{ background: '#4a2011' }} />{t.legendHQ}</span>
                  <span><i className="map-legend-dot" style={{ background: '#c05621' }} />{t.legendOpen}</span>
                  <span><i className="map-legend-dot" style={{ background: '#1f7a4c' }} />{t.legendDone}</span>
                  <span><i className="map-legend-dot" style={{ background: '#1d4ed8' }} />{t.legendPin}</span>
                </div>
              </div>

              <div>
                <div className="adm-card">
                  <div className="adm-card-header">
                    <h3 className="adm-card-title"><Icon name="pin" size={17} /><span>{t.quickReportTitle}</span></h3>
                  </div>
                  <form className="adm-form" onSubmit={handleMapReportSubmit}>
                    <label>
                      {isVi ? 'Vị trí / Tọa độ (nhấp trên bản đồ)' : 'Location / Coordinates (click map)'}
                      <input
                        required
                        name="location"
                        value={mapLocInput}
                        onChange={e => setMapLocInput(e.target.value)}
                        placeholder={isVi ? 'VD: Quận 1 (10.7769, 106.7009)' : 'e.g. District 1 (10.7769, 106.7009)'}
                      />
                    </label>
                    <label>
                      {isVi ? 'Mô tả thú cưng cần cứu hộ' : 'Animal description'}
                      <input required name="description" placeholder={isVi ? 'VD: Chó con bị thương ở chân' : 'e.g. Injured stray puppy'} />
                    </label>
                    <label>
                      {isVi ? 'Tình trạng ban đầu' : 'Initial condition'}
                      <input name="initialCondition" placeholder={isVi ? 'VD: Hoảng sợ, cần chăm sóc y tế' : 'e.g. Needs medical attention'} />
                    </label>
                    <button type="submit" className="adm-btn adm-btn-primary">{t.quickReportSubmit}</button>
                  </form>
                </div>

                <div className="adm-card">
                  <div className="adm-card-header">
                    <h3 className="adm-card-title">{t.reportListTitle(reports.length)}</h3>
                  </div>
                  <div className="map-report-list">
                    {reports.length === 0 ? <div className="adm-empty">{isVi ? 'Chưa có báo cáo cứu hộ nào.' : 'No rescue reports yet.'}</div> : null}
                    {reports.map(r => (
                      <div
                        key={r.id}
                        className={focusReportId === r.id ? 'map-report-item is-selected' : 'map-report-item'}
                        onClick={() => setFocusReportId(r.id)}
                      >
                        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 8 }}>
                          <strong>{isVi ? `Báo cáo #${r.id}` : `Report #${r.id}`}</strong>
                          <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                            <span className={`adm-badge ${STATUS_BADGE[r.status] || 'badge-gray'}`}>{r.status}</span>
                            <button
                              type="button"
                              className="adm-btn adm-btn-xs adm-btn-danger"
                              onClick={e => { e.stopPropagation(); handleDeleteReport(r.id); }}
                            >
                              {isVi ? 'Xóa' : 'Delete'}
                            </button>
                          </div>
                        </div>
                        <div style={{ fontSize: '0.84rem', marginTop: 4 }}>{r.description}</div>
                        <div style={{ display: 'flex', alignItems: 'center', gap: 4, fontSize: '0.76rem', color: 'var(--adm-text-muted)', marginTop: 4 }}>
                          <Icon name="pin" size={13} /><span>{r.location}</span>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            </div>
          ) : null}

          {/* TAB 2: PETS MANAGEMENT */}
          {tab === 'pets' ? (
            <>
              <div className="adm-card">
                <div className="adm-card-header">
                  <h2 className="adm-card-title">
                    <Icon name="paw" size={18} />
                    <span>{isVi ? `Danh sách thú nuôi (${filteredPets.length})` : `Pet Directory (${filteredPets.length})`}</span>
                  </h2>
                  <div className="adm-toolbar">
                    <div className="adm-search">
                      <Icon name="search" size={15} />
                      <input
                        value={petSearch}
                        onChange={e => setPetSearch(e.target.value)}
                        placeholder={isVi ? 'Tìm tên, loài, giống...' : 'Search name, species, breed...'}
                      />
                    </div>
                    {['ALL', 'AVAILABLE', 'RESERVED', 'ADOPTED'].map(st => (
                      <button
                        key={st}
                        type="button"
                        className={petFilter === st ? 'adm-btn adm-btn-xs adm-btn-primary' : 'adm-btn adm-btn-xs'}
                        onClick={() => setPetFilter(st)}
                      >
                        {st === 'ALL' ? (isVi ? 'Tất cả' : 'All') : st}
                      </button>
                    ))}
                  </div>
                </div>

                <div className="adm-table-wrap">
                  <table className="adm-table">
                    <thead>
                      <tr>
                        <th>ID</th>
                        <th>{isVi ? 'Thú nuôi' : 'Pet'}</th>
                        <th>{isVi ? 'Loài / Giống' : 'Species / Breed'}</th>
                        <th>{isVi ? 'Trạng thái' : 'Status'}</th>
                        <th>{isVi ? 'Mô tả' : 'Description'}</th>
                        <th>{isVi ? 'Thao tác' : 'Actions'}</th>
                      </tr>
                    </thead>
                    <tbody>
                      {filteredPets.length === 0 ? (
                        <tr><td colSpan="6" className="adm-empty">{isVi ? 'Không có thú nuôi phù hợp.' : 'No matching pets.'}</td></tr>
                      ) : null}
                      {filteredPets.map(pet => (
                        <tr key={pet.id}>
                          <td className="adm-id">#{pet.id}</td>
                          <td>
                            <div className="adm-pet-cell">
                              <img className="adm-pet-thumb" src={petThumb(pet)} alt="" loading="lazy" />
                              <strong>{pet.name}</strong>
                            </div>
                          </td>
                          <td>
                            {speciesMap.get(pet.speciesId) || '—'}
                            {pet.breedId ? ` · ${breedMap.get(pet.breedId) || ''}` : ''}
                          </td>
                          <td><span className={`adm-badge ${STATUS_BADGE[pet.status] || 'badge-gray'}`}>{pet.status}</span></td>
                          <td style={{ maxWidth: 220, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{pet.description || '—'}</td>
                          <td>
                            <div className="adm-toolbar">
                              <button type="button" className="adm-btn adm-btn-xs" onClick={() => startEditPet(pet)}>{isVi ? 'Sửa' : 'Edit'}</button>
                              {pet.status === 'AVAILABLE' ? (
                                <button type="button" className="adm-btn adm-btn-xs" onClick={() => handlePetStatus(pet.id, 'RESERVED')}>{isVi ? 'Giữ chỗ' : 'Reserve'}</button>
                              ) : null}
                              {pet.status === 'RESERVED' ? (
                                <>
                                  <button type="button" className="adm-btn adm-btn-xs adm-btn-success" onClick={() => handlePetStatus(pet.id, 'ADOPTED')}>{isVi ? 'Đã nhận nuôi' : 'Adopted'}</button>
                                  <button type="button" className="adm-btn adm-btn-xs" onClick={() => handlePetStatus(pet.id, 'AVAILABLE')}>{isVi ? 'Mở lại' : 'Reopen'}</button>
                                </>
                              ) : null}
                              <button type="button" className="adm-btn adm-btn-xs" onClick={() => openHealth(pet.id)}>
                                <Icon name="heart" size={13} /><span>{isVi ? 'Sức khỏe' : 'Health'}</span>
                              </button>
                              <button type="button" className="adm-btn adm-btn-xs adm-btn-danger" onClick={() => handleDeletePet(pet)}>{isVi ? 'Xóa' : 'Delete'}</button>
                            </div>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>

              {healthPetId ? (
                <div className="adm-card">
                  <div className="adm-card-header">
                    <h3 className="adm-card-title">
                      <Icon name="heart" size={17} />
                      <span>{isVi ? 'Hồ sơ sức khỏe:' : 'Health Records:'} {petMap.get(healthPetId)?.name} (#{healthPetId})</span>
                    </h3>
                    <button type="button" className="adm-btn adm-btn-xs" onClick={() => setHealthPetId(null)}>{isVi ? 'Đóng' : 'Close'}</button>
                  </div>
                  <div style={{ display: 'grid', gap: 8, marginBottom: 12 }}>
                    {healthList.length === 0 ? <div className="adm-empty">{isVi ? 'Chưa có ghi nhận y tế nào.' : 'No health records yet.'}</div> : null}
                    {healthList.map(h => (
                      <div key={h.id} style={{ padding: '9px 12px', borderRadius: 8, background: 'var(--adm-surface-muted)', border: '1px solid var(--adm-border)', fontSize: '0.85rem' }}>
                        <strong>#{h.id}</strong> — {h.details}
                      </div>
                    ))}
                  </div>
                  <form className="adm-form" onSubmit={handleAddHealth}>
                    <div style={{ display: 'flex', gap: 8 }}>
                      <input required name="details" placeholder={isVi ? 'VD: Đã tiêm phòng 5 bệnh, tẩy giun định kỳ' : 'e.g. Vaccinated & dewormed'} />
                      <button type="submit" className="adm-btn adm-btn-primary">{isVi ? 'Thêm ghi chú' : 'Add record'}</button>
                    </div>
                  </form>
                </div>
              ) : null}

              <div className="adm-grid-2">
                <div className="adm-card" id="pet-form-card">
                  <div className="adm-card-header">
                    <h3 className="adm-card-title">
                      {petForm.id
                        ? (isVi ? `Chỉnh sửa thú nuôi #${petForm.id}` : `Edit Pet #${petForm.id}`)
                        : (isVi ? 'Thêm hồ sơ thú nuôi mới' : 'Add New Pet Profile')}
                    </h3>
                    {petForm.id ? (
                      <button type="button" className="adm-btn adm-btn-xs" onClick={() => setPetForm(emptyPetForm)}>
                        {isVi ? 'Hủy sửa' : 'Cancel'}
                      </button>
                    ) : null}
                  </div>
                  <form className="adm-form" onSubmit={handleSavePet} noValidate>
                    <label>
                      {isVi ? 'Tên thú nuôi *' : 'Pet name *'}
                      <input
                        value={petForm.name}
                        onChange={e => setPetForm(p => ({ ...p, name: e.target.value }))}
                        placeholder="VD: Milo"
                      />
                    </label>
                    <div className="adm-form-row">
                      <label>
                        {isVi ? 'Loài' : 'Species'}
                        <select
                          value={petForm.speciesId}
                          onChange={e => setPetForm(p => ({ ...p, speciesId: e.target.value }))}
                        >
                          <option value="">— {isVi ? 'Chọn loài' : 'Select species'} —</option>
                          {species.map(s => <option key={s.id} value={s.id}>{s.name}</option>)}
                        </select>
                      </label>
                      <label>
                        {isVi ? 'Giống' : 'Breed'}
                        <select
                          value={petForm.breedId}
                          onChange={e => setPetForm(p => ({ ...p, breedId: e.target.value }))}
                        >
                          <option value="">— {isVi ? 'Chọn giống' : 'Select breed'} —</option>
                          {breeds.map(b => <option key={b.id} value={b.id}>{b.name} ({speciesMap.get(b.speciesId)})</option>)}
                        </select>
                      </label>
                    </div>

                    {/* PET PHOTO PICKER */}
                    <div className="photo-picker">
                      <div className="photo-picker-top">
                        <img
                          className="photo-preview"
                          src={petForm.imageUrl || '/pets/pet-lineup.webp'}
                          alt="Preview"
                        />
                        <div style={{ display: 'grid', gap: 6, minWidth: 0, flex: 1 }}>
                          <span style={{ fontSize: '0.8rem', fontWeight: 700 }}>
                            {isVi ? 'Ảnh đại diện thú nuôi (chọn mẫu, tải từ máy hoặc dán link)' : 'Pet Photo (choose preset, upload file, or paste URL)'}
                          </span>
                          <label className="adm-btn adm-btn-xs photo-upload-label">
                            <span>{isVi ? 'Tải ảnh từ máy' : 'Upload from device'}</span>
                            <input type="file" accept="image/*" onChange={handlePetPhotoFile} />
                          </label>
                        </div>
                      </div>
                      <div className="photo-presets">
                        {PRESET_PET_PHOTOS.map(preset => (
                          <button
                            key={preset.url}
                            type="button"
                            title={preset.label}
                            className={petForm.imageUrl === preset.url ? 'photo-preset-btn is-selected' : 'photo-preset-btn'}
                            onClick={() => setPetForm(p => ({ ...p, imageUrl: preset.url }))}
                          >
                            <img src={preset.url} alt={preset.label} />
                          </button>
                        ))}
                      </div>
                      <input
                        value={petForm.imageUrl.startsWith('data:image/') ? '' : petForm.imageUrl}
                        onChange={e => setPetForm(p => ({ ...p, imageUrl: e.target.value }))}
                        placeholder={petForm.imageUrl.startsWith('data:image/')
                          ? (isVi ? 'Đã chọn ảnh tải từ máy (nhập link để thay thế)' : 'Uploaded local image selected (paste URL to replace)')
                          : (isVi ? 'Hoặc dán đường dẫn ảnh (/pets/... hoặc https://...)' : 'Or paste image URL (/pets/... or https://...)')}
                      />
                    </div>

                    <label>
                      {isVi ? 'Mô tả' : 'Description'}
                      <textarea
                        rows="2"
                        value={petForm.description}
                        onChange={e => setPetForm(p => ({ ...p, description: e.target.value }))}
                        placeholder={isVi ? 'Tính cách, tình trạng sức khỏe...' : 'Temperament, care notes...'}
                      />
                    </label>
                    <div className="adm-form-actions">
                      <button type="submit" className="adm-btn adm-btn-primary">
                        {petForm.id ? (isVi ? 'Lưu thay đổi' : 'Save Changes') : (isVi ? 'Thêm thú nuôi' : 'Create Pet')}
                      </button>
                      {petForm.id ? (
                        <button type="button" className="adm-btn" onClick={() => setPetForm(emptyPetForm)}>
                          {isVi ? 'Hủy' : 'Cancel'}
                        </button>
                      ) : null}
                    </div>
                  </form>
                </div>

                <div className="adm-card">
                  <div className="adm-card-header"><h3 className="adm-card-title">{isVi ? 'Thêm Loài & Giống mới' : 'Add Species & Breed'}</h3></div>
                  <form className="adm-form" style={{ marginBottom: 14 }} onSubmit={handleCreateSpecies}>
                    <label>{isVi ? 'Tên loài mới' : 'New species name'}<input required name="name" placeholder="VD: Guinea Pig" /></label>
                    <button type="submit" className="adm-btn adm-btn-primary">{isVi ? 'Thêm loài' : 'Add Species'}</button>
                  </form>
                  <form className="adm-form" onSubmit={handleCreateBreed}>
                    <div className="adm-form-row">
                      <label>{isVi ? 'Tên giống mới' : 'New breed name'}<input required name="name" placeholder="VD: Corgi" /></label>
                      <label>
                        {isVi ? 'Thuộc loài' : 'Species'}
                        <select required name="speciesId" defaultValue={species[0]?.id || ''}>
                          {species.map(s => <option key={s.id} value={s.id}>{s.name}</option>)}
                        </select>
                      </label>
                    </div>
                    <button type="submit" className="adm-btn">{isVi ? 'Thêm giống' : 'Add Breed'}</button>
                  </form>
                </div>
              </div>
            </>
          ) : null}

          {/* TAB 3: RESCUE TEAMS & CASES */}
          {tab === 'rescues' ? (
            <>
              <div className="adm-grid-2">
                <div className="adm-card">
                  <div className="adm-card-header"><h2 className="adm-card-title"><Icon name="shield" size={18} /><span>{isVi ? `Đội cứu hộ (${teams.length})` : `Rescue Teams (${teams.length})`}</span></h2></div>
                  <div className="adm-table-wrap" style={{ marginBottom: 14 }}>
                    <table className="adm-table">
                      <thead><tr><th>ID</th><th>{isVi ? 'Tên đội' : 'Team name'}</th><th>{isVi ? 'Liên hệ' : 'Contact'}</th><th>{isVi ? 'Thao tác' : 'Actions'}</th></tr></thead>
                      <tbody>
                        {teams.length === 0 ? <tr><td colSpan="4" className="adm-empty">{isVi ? 'Chưa có đội cứu hộ nào.' : 'No rescue teams yet.'}</td></tr> : null}
                        {teams.map(tm => (
                          <tr key={tm.id}>
                            <td className="adm-id">#{tm.id}</td>
                            <td><strong>{tm.name}</strong></td>
                            <td>{tm.contact || '—'}</td>
                            <td>
                              <div className="adm-toolbar">
                                <button type="button" className="adm-btn adm-btn-xs" onClick={() => setTeamForm({ id: tm.id, name: tm.name || '', contact: tm.contact || '' })}>{isVi ? 'Sửa' : 'Edit'}</button>
                                <button type="button" className="adm-btn adm-btn-xs adm-btn-danger" onClick={() => handleDeleteTeam(tm)}>{isVi ? 'Xóa' : 'Delete'}</button>
                              </div>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                  <form className="adm-form" onSubmit={handleSaveTeam} noValidate>
                    <div className="adm-form-row">
                      <label>
                        {isVi ? 'Tên đội cứu hộ *' : 'Team name *'}
                        <input value={teamForm.name} onChange={e => setTeamForm(t => ({ ...t, name: e.target.value }))} placeholder={isVi ? 'VD: Đội Cứu Hộ Q7' : 'e.g. District 7 Team'} />
                      </label>
                      <label>
                        {isVi ? 'Số điện thoại' : 'Phone'}
                        <input value={teamForm.contact} onChange={e => setTeamForm(t => ({ ...t, contact: e.target.value }))} placeholder="0901234567" />
                      </label>
                    </div>
                    <div className="adm-form-actions">
                      <button type="submit" className="adm-btn adm-btn-primary">
                        {teamForm.id ? (isVi ? `Cập nhật đội #${teamForm.id}` : `Update Team #${teamForm.id}`) : (isVi ? 'Thêm đội cứu hộ' : 'Add Rescue Team')}
                      </button>
                      {teamForm.id ? (
                        <button type="button" className="adm-btn" onClick={() => setTeamForm({ id: null, name: '', contact: '' })}>{isVi ? 'Hủy' : 'Cancel'}</button>
                      ) : null}
                    </div>
                  </form>
                </div>

                <div className="adm-card">
                  <div className="adm-card-header"><h2 className="adm-card-title">{isVi ? 'Phân công ca cứu hộ' : 'Assign Rescue Case'}</h2></div>
                  <form className="adm-form" onSubmit={handleCreateCase}>
                    <label>
                      {isVi ? 'Chọn báo cáo cứu hộ' : 'Select rescue report'}
                      <select required name="reportId" defaultValue="">
                        <option value="">— {isVi ? 'Chọn báo cáo' : 'Select report'} —</option>
                        {reports.filter(r => r.status !== 'RESCUED').map(r => (
                          <option key={r.id} value={r.id}>#{r.id} · {r.description} ({r.location})</option>
                        ))}
                      </select>
                    </label>
                    <label>
                      {isVi ? 'Chọn đội cứu hộ phụ trách' : 'Select rescue team'}
                      <select required name="teamId" defaultValue="">
                        <option value="">— {isVi ? 'Chọn đội' : 'Select team'} —</option>
                        {teams.map(tm => <option key={tm.id} value={tm.id}>#{tm.id} · {tm.name}</option>)}
                      </select>
                    </label>
                    <button type="submit" className="adm-btn adm-btn-primary">{isVi ? 'Tạo ca cứu hộ' : 'Create Rescue Case'}</button>
                  </form>
                </div>
              </div>

              <div className="adm-card">
                <div className="adm-card-header"><h2 className="adm-card-title">{isVi ? `Danh sách Ca cứu hộ (${cases.length})` : `Rescue Cases (${cases.length})`}</h2></div>
                <div className="adm-table-wrap">
                  <table className="adm-table">
                    <thead>
                      <tr><th>ID</th><th>{isVi ? 'Báo cáo' : 'Report'}</th><th>{isVi ? 'Đội phụ trách' : 'Assigned Team'}</th><th>{isVi ? 'Trạng thái' : 'Status'}</th><th>{isVi ? 'Thao tác' : 'Action'}</th></tr>
                    </thead>
                    <tbody>
                      {cases.length === 0 ? <tr><td colSpan="5" className="adm-empty">{isVi ? 'Chưa có ca cứu hộ nào.' : 'No rescue cases yet.'}</td></tr> : null}
                      {cases.map(c => {
                        const rep = reportMap.get(c.reportId);
                        const tm = teamMap.get(c.teamId);
                        return (
                          <tr key={c.id}>
                            <td className="adm-id">#{c.id}</td>
                            <td>#{c.reportId} {rep ? `— ${rep.description} (${rep.location})` : ''}</td>
                            <td>{tm ? tm.name : `Team #${c.teamId}`}</td>
                            <td><span className={`adm-badge ${STATUS_BADGE[c.status] || 'badge-gray'}`}>{c.status}</span></td>
                            <td>
                              {c.status !== 'COMPLETED' ? (
                                <button type="button" className="adm-btn adm-btn-xs adm-btn-success" onClick={() => handleCompleteCase(c.id)}>
                                  {isVi ? 'Hoàn tất & Tạo thú nuôi' : 'Complete & Create Pet'}
                                </button>
                              ) : <span style={{ fontSize: '0.78rem', color: 'var(--adm-text-muted)' }}>{isVi ? 'Đã hoàn tất' : 'Completed'}</span>}
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              </div>
            </>
          ) : null}

          {/* TAB 4: USERS & ADOPTION REQUESTS */}
          {tab === 'users' ? (
            <>
              <div className="adm-card">
                <div className="adm-card-header"><h2 className="adm-card-title"><Icon name="users" size={18} /><span>{isVi ? `Đơn đăng ký nhận nuôi (${requests.length})` : `Adoption Requests (${requests.length})`}</span></h2></div>
                <div className="adm-table-wrap">
                  <table className="adm-table">
                    <thead>
                      <tr><th>ID</th><th>{isVi ? 'Người nhận nuôi' : 'Adopter'}</th><th>{isVi ? 'Thú nuôi' : 'Pet'}</th><th>{isVi ? 'Trạng thái' : 'Status'}</th><th>{isVi ? 'Thao tác xét duyệt' : 'Review Actions'}</th></tr>
                    </thead>
                    <tbody>
                      {requests.length === 0 ? <tr><td colSpan="5" className="adm-empty">{isVi ? 'Chưa có đơn đăng ký nào.' : 'No adoption requests yet.'}</td></tr> : null}
                      {requests.map(req => {
                        const ad = adopterMap.get(req.adopterId);
                        const pt = petMap.get(req.petId);
                        const ho = handoverByRequest.get(req.id);
                        return (
                          <tr key={req.id}>
                            <td className="adm-id">#{req.id}</td>
                            <td>{ad ? `${ad.fullName} (${ad.email})` : `Adopter #${req.adopterId}`}</td>
                            <td>{pt ? `${pt.name} (#${pt.id})` : `Pet #${req.petId}`}</td>
                            <td><span className={`adm-badge ${STATUS_BADGE[req.status] || 'badge-gray'}`}>{req.status}</span></td>
                            <td>
                              <div className="adm-toolbar">
                                {req.status === 'PENDING' ? (
                                  <>
                                    <button type="button" className="adm-btn adm-btn-xs adm-btn-success" onClick={() => handleReviewRequest(req.id, 'APPROVED')}>{isVi ? 'Duyệt' : 'Approve'}</button>
                                    <button type="button" className="adm-btn adm-btn-xs adm-btn-danger" onClick={() => handleReviewRequest(req.id, 'REJECTED')}>{isVi ? 'Từ chối' : 'Reject'}</button>
                                  </>
                                ) : null}
                                {req.status === 'APPROVED' && !ho ? (
                                  <button type="button" className="adm-btn adm-btn-xs adm-btn-primary" onClick={() => handleScheduleHandover(req.id)}>{isVi ? 'Hẹn bàn giao' : 'Schedule Handover'}</button>
                                ) : null}
                                {req.status === 'APPROVED' && ho ? (
                                  <button type="button" className="adm-btn adm-btn-xs adm-btn-success" onClick={() => handleCompleteHandover(ho.id)}>{isVi ? 'Hoàn tất bàn giao' : 'Complete Handover'}</button>
                                ) : null}
                                {(req.status === 'PENDING' || req.status === 'APPROVED') ? (
                                  <button type="button" className="adm-btn adm-btn-xs" onClick={() => handleCancelRequest(req.id)}>{isVi ? 'Hủy' : 'Cancel'}</button>
                                ) : null}
                              </div>
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              </div>

              <div className="adm-grid-2">
                <div className="adm-card">
                  <div className="adm-card-header"><h2 className="adm-card-title">{isVi ? `Danh sách người dùng (${adopters.length})` : `Registered Adopters (${adopters.length})`}</h2></div>
                  <div className="adm-table-wrap" style={{ marginBottom: 14 }}>
                    <table className="adm-table">
                      <thead><tr><th>ID</th><th>{isVi ? 'Họ tên' : 'Full Name'}</th><th>Email</th><th>{isVi ? 'Điện thoại' : 'Phone'}</th><th>{isVi ? 'Thao tác' : 'Actions'}</th></tr></thead>
                      <tbody>
                        {adopters.length === 0 ? <tr><td colSpan="5" className="adm-empty">{isVi ? 'Chưa có người dùng nào.' : 'No adopters yet.'}</td></tr> : null}
                        {adopters.map(a => (
                          <tr key={a.id}>
                            <td className="adm-id">#{a.id}</td>
                            <td><strong>{a.fullName}</strong></td>
                            <td>{a.email}</td>
                            <td>{a.phone}</td>
                            <td>
                              <div className="adm-toolbar">
                                <button type="button" className="adm-btn adm-btn-xs" onClick={() => setAdopterForm({ id: a.id, fullName: a.fullName || '', email: a.email || '', phone: a.phone || '', address: a.address || '' })}>{isVi ? 'Sửa' : 'Edit'}</button>
                                <button type="button" className="adm-btn adm-btn-xs adm-btn-danger" onClick={() => handleDeleteAdopter(a)}>{isVi ? 'Xóa' : 'Delete'}</button>
                              </div>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                  <form className="adm-form" onSubmit={handleSaveAdopter} noValidate>
                    <div className="adm-form-row">
                      <label>{isVi ? 'Họ và tên *' : 'Full name *'}<input value={adopterForm.fullName} onChange={e => setAdopterForm(a => ({ ...a, fullName: e.target.value }))} placeholder="Nguyễn Văn A" /></label>
                      <label>Email *<input type="email" value={adopterForm.email} onChange={e => setAdopterForm(a => ({ ...a, email: e.target.value }))} placeholder="email@example.com" /></label>
                    </div>
                    <div className="adm-form-row">
                      <label>{isVi ? 'Số điện thoại *' : 'Phone *'}<input value={adopterForm.phone} onChange={e => setAdopterForm(a => ({ ...a, phone: e.target.value }))} placeholder="0901234567" /></label>
                      <label>{isVi ? 'Địa chỉ' : 'Address'}<input value={adopterForm.address} onChange={e => setAdopterForm(a => ({ ...a, address: e.target.value }))} placeholder="Quận 1, TP.HCM" /></label>
                    </div>
                    <div className="adm-form-actions">
                      <button type="submit" className="adm-btn adm-btn-primary">
                        {adopterForm.id ? (isVi ? `Cập nhật người dùng #${adopterForm.id}` : `Update Adopter #${adopterForm.id}`) : (isVi ? 'Thêm người dùng' : 'Add Adopter')}
                      </button>
                      {adopterForm.id ? (
                        <button type="button" className="adm-btn" onClick={() => setAdopterForm({ id: null, fullName: '', email: '', phone: '', address: '' })}>{isVi ? 'Hủy' : 'Cancel'}</button>
                      ) : null}
                    </div>
                  </form>
                </div>

                <div className="adm-card">
                  <div className="adm-card-header"><h2 className="adm-card-title"><Icon name="bell" size={17} /><span>{isVi ? 'Nhật ký thông báo (AMQP)' : 'Event Notifications (AMQP)'}</span></h2></div>
                  <div className="adm-table-wrap">
                    <table className="adm-table">
                      <thead><tr><th>ID</th><th>{isVi ? 'Sự kiện' : 'Event'}</th><th>{isVi ? 'Chi tiết' : 'Details'}</th></tr></thead>
                      <tbody>
                        {notifications.length === 0 ? <tr><td colSpan="3" className="adm-empty">{isVi ? 'Chưa có sự kiện nào từ RabbitMQ.' : 'No RabbitMQ events yet.'}</td></tr> : null}
                        {notifications.map(n => (
                          <tr key={n.id}>
                            <td className="adm-id">#{n.id}</td>
                            <td><span className="adm-badge badge-blue">{n.eventType || 'EVENT'}</span></td>
                            <td style={{ fontSize: '0.78rem' }}>{n.message || `Request #${n.adoptionRequestId} · Pet #${n.petId}`}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>
              </div>
            </>
          ) : null}
          </div>
        </main>
      </div>

      {/* CUSTOM CONFIRM MODAL (NO NATIVE BROWSER POPUP) */}
      {confirmDialog ? (
        <div
          className="adm-modal-backdrop"
          role="dialog"
          aria-modal="true"
          aria-labelledby="confirm-modal-title"
          onClick={() => setConfirmDialog(null)}
        >
          <div className="adm-modal" onClick={e => e.stopPropagation()}>
            <div className="adm-modal-head">
              <div className="adm-modal-icon is-danger"><Icon name="shield" size={20} /></div>
              <div>
                <h3 id="confirm-modal-title">{confirmDialog.title}</h3>
                <p>{confirmDialog.message}</p>
              </div>
            </div>
            <div className="adm-modal-footer">
              <button type="button" className="adm-btn" onClick={() => setConfirmDialog(null)}>
                {isVi ? 'Hủy bỏ' : 'Cancel'}
              </button>
              <button
                type="button"
                className="adm-btn adm-btn-danger"
                style={{ background: '#b91c1c', borderColor: '#b91c1c', color: '#fff' }}
                onClick={async () => {
                  const fn = confirmDialog.onConfirm;
                  setConfirmDialog(null);
                  await fn();
                }}
              >
                {confirmDialog.confirmLabel}
              </button>
            </div>
          </div>
        </div>
      ) : null}

      {/* CUSTOM COMPLETE RESCUE CASE MODAL */}
      {completeModal ? (
        <div
          className="adm-modal-backdrop"
          role="dialog"
          aria-modal="true"
          aria-labelledby="complete-modal-title"
          onClick={() => setCompleteModal(null)}
        >
          <div className="adm-modal" onClick={e => e.stopPropagation()}>
            <div className="adm-modal-head">
              <div className="adm-modal-icon is-primary"><Icon name="paw" size={20} /></div>
              <div>
                <h3 id="complete-modal-title">
                  {isVi ? `Hoàn tất ca cứu hộ #${completeModal.caseId}` : `Complete Rescue Case #${completeModal.caseId}`}
                </h3>
                <p>{isVi ? 'Nhập thông tin thú nuôi để tự động tạo hồ sơ nhận nuôi bên Pet Service.' : 'Enter pet details to publish a new adoption profile in Pet Service.'}</p>
              </div>
            </div>
            <form className="adm-form" style={{ marginTop: 14 }} onSubmit={submitCompleteCase} noValidate>
              <label>
                {isVi ? 'Tên thú nuôi *' : 'Pet name *'}
                <input
                  autoFocus
                  value={completeModal.petName}
                  onChange={e => setCompleteModal(m => ({ ...m, petName: e.target.value }))}
                  placeholder="VD: Lucky"
                />
              </label>
              <label>
                {isVi ? 'Loài' : 'Species'}
                <select
                  value={completeModal.speciesId}
                  onChange={e => setCompleteModal(m => ({ ...m, speciesId: e.target.value }))}
                >
                  <option value="">— {isVi ? 'Chọn loài' : 'Select species'} —</option>
                  {species.map(s => <option key={s.id} value={s.id}>{s.name}</option>)}
                </select>
              </label>
              <div className="adm-modal-footer">
                <button type="button" className="adm-btn" onClick={() => setCompleteModal(null)}>
                  {isVi ? 'Hủy bỏ' : 'Cancel'}
                </button>
                <button type="submit" className="adm-btn adm-btn-success">
                  {isVi ? 'Hoàn tất & Tạo hồ sơ' : 'Complete & Publish'}
                </button>
              </div>
            </form>
          </div>
        </div>
      ) : null}
    </div>
  );
}
