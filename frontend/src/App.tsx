import { useState, useEffect, useCallback } from 'react';
import type { SkillItem, Profile, TargetEnvironment, AdoptScanResult, ToastMessage, ProfileSkill } from './types';
import { Navbar } from './components/Navbar';
import { AdoptionBanner } from './components/AdoptionBanner';
import { ProfileSidebar } from './components/ProfileSidebar';
import { SkillList } from './components/SkillList';
import { CreateSkillModal } from './components/CreateSkillModal';
import { ProfileModal } from './components/ProfileModal';
import { ScanModal } from './components/ScanModal';
import { Toast } from './components/Toast';

export function App() {
  const [skills, setSkills] = useState<SkillItem[]>([]);
  const [profiles, setProfiles] = useState<Profile[]>([]);
  const [targets, setTargets] = useState<TargetEnvironment[]>([]);
  const [selectedTargetId, setSelectedTargetId] = useState<string>('gemini-global');
  const [selectedProfileId, setSelectedProfileId] = useState<string>('default');

  const [scanResults, setScanResults] = useState<AdoptScanResult[]>([]);
  const [isSyncing, setIsSyncing] = useState(false);
  const [isAdopting, setIsAdopting] = useState(false);
  const [isApplying, setIsApplying] = useState(false);

  // Modals
  const [isCreateSkillOpen, setIsCreateSkillOpen] = useState(false);
  const [isProfileModalOpen, setIsProfileModalOpen] = useState(false);
  const [editingProfile, setEditingProfile] = useState<Profile | null>(null);
  const [isScanModalOpen, setIsScanModalOpen] = useState(false);

  // Toasts
  const [toasts, setToasts] = useState<ToastMessage[]>([]);

  const addToast = (text: string, type: 'success' | 'error' | 'info' = 'success') => {
    const id = Date.now().toString() + Math.random().toString().slice(2, 6);
    setToasts((prev) => [...prev, { id, text, type }]);
    setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id));
    }, 4500);
  };

  const removeToast = (id: string) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  };

  // 載入資料
  const loadData = useCallback(async () => {
    try {
      const [skillsRes, profilesRes, targetsRes] = await Promise.all([
        fetch('/api/skills').then((r) => r.json()),
        fetch('/api/profiles').then((r) => r.json()),
        fetch('/api/targets').then((r) => r.json()),
      ]);

      if (skillsRes.success) setSkills(skillsRes.data);
      if (profilesRes.success) setProfiles(profilesRes.data);
      if (targetsRes.success) {
        setTargets(targetsRes.data);
        if (targetsRes.data.length > 0 && !selectedTargetId) {
          setSelectedTargetId(targetsRes.data[0].id);
        }
      }
    } catch (err: any) {
      addToast('無法連線至後端服務: ' + err.message, 'error');
    }
  }, [selectedTargetId]);

  // 掃描目標環境
  const scanTarget = useCallback(async (targetId: string) => {
    if (!targetId) return;
    try {
      const res = await fetch(`/api/targets/${targetId}/scan`, { method: 'POST' }).then((r) => r.json());
      if (res.success) {
        setScanResults(res.data);
      }
    } catch (err: any) {
      console.warn('掃描失敗:', err);
    }
  }, []);

  useEffect(() => {
    loadData();
  }, [loadData]);

  useEffect(() => {
    if (selectedTargetId) {
      scanTarget(selectedTargetId);
    }
  }, [selectedTargetId, scanTarget]);

  const currentTarget = targets.find((t) => t.id === selectedTargetId);
  const currentProfile = profiles.find((p) => p.id === selectedProfileId) || profiles[0];

  const unmanagedCount = scanResults.filter((s) => !s.isLink && !s.alreadyManaged).length;

  // 上游同步
  const handleSyncUpstream = async () => {
    setIsSyncing(true);
    try {
      const res = await fetch('/api/sync', { method: 'POST' }).then((r) => r.json());
      if (res.success) {
        addToast(res.message, 'success');
        await loadData();
      } else {
        addToast(res.message || '上游同步發生錯誤', 'error');
      }
    } catch (err: any) {
      addToast('同步失敗: ' + err.message, 'error');
    } finally {
      setIsSyncing(false);
    }
  };

  // 接管全部原生技能
  const handleAdoptAll = async () => {
    if (!selectedTargetId) return;
    setIsAdopting(true);
    try {
      const res = await fetch(`/api/targets/${selectedTargetId}/adopt`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ profileId: selectedProfileId }),
      }).then((r) => r.json());

      if (res.success) {
        addToast(res.message, 'success');
        await loadData();
        await scanTarget(selectedTargetId);
      } else {
        addToast(res.message || '接管失敗', 'error');
      }
    } catch (err: any) {
      addToast('接管失敗: ' + err.message, 'error');
    } finally {
      setIsAdopting(false);
    }
  };

  // 一鍵套用 Profile
  const handleApplyProfile = async (profileId: string) => {
    if (!selectedTargetId) return;
    setIsApplying(true);
    try {
      const res = await fetch(`/api/profiles/${profileId}/apply`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ targetId: selectedTargetId }),
      }).then((r) => r.json());

      if (res.success) {
        addToast(res.message, 'success');
        await loadData();
        await scanTarget(selectedTargetId);
      } else {
        addToast(res.message || '套用失敗', 'error');
      }
    } catch (err: any) {
      addToast('套用失敗: ' + err.message, 'error');
    } finally {
      setIsApplying(false);
    }
  };

  // 技能勾選切換
  const handleToggleSkillInProfile = async (skillId: string) => {
    if (!currentProfile) return;

    const exists = currentProfile.skills.some((s) => s.skillId === skillId);
    let updatedSkills: ProfileSkill[];

    if (exists) {
      updatedSkills = currentProfile.skills.filter((s) => s.skillId !== skillId);
    } else {
      updatedSkills = [...currentProfile.skills, { skillId }];
    }

    try {
      const res = await fetch(`/api/profiles/${currentProfile.id}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ skills: updatedSkills }),
      }).then((r) => r.json());

      if (res.success) {
        setProfiles((prev) =>
          prev.map((p) => (p.id === currentProfile.id ? { ...p, skills: updatedSkills } : p))
        );
      }
    } catch (err: any) {
      addToast('更新情境配置失敗: ' + err.message, 'error');
    }
  };

  // 新增自訂技能
  const handleCreateSkill = async (data: {
    name: string;
    displayName: string;
    description: string;
    category: string;
    tags: string[];
    skillContent: string;
  }) => {
    const res = await fetch('/api/skills', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(data),
    }).then((r) => r.json());

    if (res.success) {
      addToast(`自訂技能 [${data.displayName}] 已建立並加入中心庫！`, 'success');
      await loadData();
    } else {
      addToast(res.message || '建立技能失敗', 'error');
    }
  };

  // 儲存 Profile
  const handleSaveProfile = async (data: {
    id?: string;
    name: string;
    description: string;
    skills: ProfileSkill[];
  }) => {
    if (data.id) {
      // 編輯
      const res = await fetch(`/api/profiles/${data.id}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name: data.name,
          description: data.description,
          skills: data.skills,
        }),
      }).then((r) => r.json());

      if (res.success) {
        addToast(`Profile [${data.name}] 已儲存！`, 'success');
        await loadData();
      } else {
        addToast(res.message || '儲存失敗', 'error');
      }
    } else {
      // 新增
      const res = await fetch('/api/profiles', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name: data.name,
          description: data.description,
          skills: data.skills,
        }),
      }).then((r) => r.json());

      if (res.success) {
        addToast(`新情境 [${data.name}] 建立成功！`, 'success');
        setSelectedProfileId(res.data.id);
        await loadData();
      } else {
        addToast(res.message || '建立失敗', 'error');
      }
    }
  };

  // 刪除 Profile
  const handleDeleteProfile = async (id: string) => {
    if (!confirm('確定要刪除這個 Profile 嗎？')) return;
    try {
      const res = await fetch(`/api/profiles/${id}`, { method: 'DELETE' }).then((r) => r.json());
      if (res.success) {
        addToast('Profile 已刪除', 'success');
        setSelectedProfileId('default');
        await loadData();
      } else {
        addToast(res.message || '無法刪除 Profile', 'error');
      }
    } catch (err: any) {
      addToast('刪除失敗: ' + err.message, 'error');
    }
  };

  // 刪除技能
  const handleDeleteSkill = async (id: string) => {
    if (!confirm('確定要自中心庫中刪除這項技能嗎？')) return;
    try {
      const res = await fetch(`/api/skills/${id}`, { method: 'DELETE' }).then((r) => r.json());
      if (res.success) {
        addToast('技能已自中心庫移除', 'success');
        await loadData();
      } else {
        addToast(res.message || '無法刪除技能', 'error');
      }
    } catch (err: any) {
      addToast('刪除失敗: ' + err.message, 'error');
    }
  };

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100 flex flex-col selection:bg-indigo-500/30 selection:text-indigo-200">
      {/* Navbar */}
      <Navbar
        targets={targets}
        selectedTargetId={selectedTargetId}
        onSelectTarget={setSelectedTargetId}
        onOpenScanModal={() => setIsScanModalOpen(true)}
        onOpenCreateSkill={() => setIsCreateSkillOpen(true)}
        onSyncUpstream={handleSyncUpstream}
        isSyncing={isSyncing}
        unmanagedCount={unmanagedCount}
      />

      {/* Adoption Banner (若偵測到原生未接管技能) */}
      <AdoptionBanner
        unmanagedCount={unmanagedCount}
        targetName={currentTarget?.name || '目標環境'}
        onAdoptAll={handleAdoptAll}
        isAdopting={isAdopting}
      />

      {/* Main Content Layout */}
      <main className="flex-1 max-w-7xl mx-auto w-full px-6 py-6 flex flex-col lg:flex-row gap-6">
        {/* Left: Profile Sidebar */}
        <ProfileSidebar
          profiles={profiles}
          selectedProfileId={selectedProfileId}
          onSelectProfile={setSelectedProfileId}
          onOpenCreateProfile={() => {
            setEditingProfile(null);
            setIsProfileModalOpen(true);
          }}
          onOpenEditProfile={(p) => {
            setEditingProfile(p);
            setIsProfileModalOpen(true);
          }}
          onDeleteProfile={handleDeleteProfile}
          onApplyProfile={handleApplyProfile}
          activeTargetProfileId={currentTarget?.activeProfileId || null}
          isApplying={isApplying}
        />

        {/* Right: Skills List */}
        <SkillList
          skills={skills}
          currentProfile={currentProfile}
          onToggleSkillInProfile={handleToggleSkillInProfile}
          onDeleteSkill={handleDeleteSkill}
        />
      </main>

      {/* Modals */}
      <CreateSkillModal
        isOpen={isCreateSkillOpen}
        onClose={() => setIsCreateSkillOpen(false)}
        onCreate={handleCreateSkill}
      />

      <ProfileModal
        isOpen={isProfileModalOpen}
        onClose={() => {
          setIsProfileModalOpen(false);
          setEditingProfile(null);
        }}
        profile={editingProfile}
        allSkills={skills}
        onSave={handleSaveProfile}
      />

      <ScanModal
        isOpen={isScanModalOpen}
        onClose={() => setIsScanModalOpen(false)}
        target={currentTarget}
        scanResults={scanResults}
        onAdoptAll={handleAdoptAll}
        isAdopting={isAdopting}
        onRefreshScan={() => selectedTargetId && scanTarget(selectedTargetId)}
      />

      {/* Toast Notifications */}
      <Toast toasts={toasts} onRemove={removeToast} />
    </div>
  );
}

export default App;
