import { createContext, useCallback, useContext, useEffect, useState } from "react";
import { toast } from "sonner";
import {
  addBranchGood,
  addBrandModel,
  addBrandModelService,
  deleteBranchGood,
  deleteBrandModel,
  deleteBrandModelService,
  updateBrandModel,
  fetchAuthedBlob,
  fetchBranchProfile,
  fetchStaffBranches,
  patchBranchProfile,
  patchStaffName,
  uploadBranchPhoto,
  uploadStaffPhoto,
} from "@/lib/staff-catalog";

function pickBranch(org, branchId) {
  const branches = org?.partner?.branches || [];
  if (branchId != null) {
    const match = branches.find((row) => row.id === branchId);
    if (match) return match;
  }
  return branches[0] || null;
}

function mergeProfile(profile, org) {
  const branch = pickBranch(org, profile?.branchId);
  const staffRole = profile?.staffRole || org?.staffRole || "";
  return {
    ...(profile || {}),
    goods: profile?.goods || [],
    brandModelServices: profile?.brandModelServices || [],
    canUploadBranchPhoto:
      profile?.canUploadBranchPhoto ?? staffRole === "BRANCH_ADMIN",
    hasPhoto: profile?.hasPhoto ?? Boolean(branch?.photo),
    hasStaffPhoto: Boolean(profile?.hasStaffPhoto),
    branchId: profile?.branchId ?? branch?.id ?? null,
    name: profile?.name || branch?.name || "",
    instagram: profile?.instagram || branch?.instagram || "",
    contactEmail: profile?.contactEmail || branch?.contactEmail || "",
    staffName: profile?.staffName || org?.staffName || "",
    staffSurname: profile?.staffSurname || org?.staffSurname || "",
    staffRole,
  };
}

const StaffProfileContext = createContext(null);

export function useStaffProfile() {
  const ctx = useContext(StaffProfileContext);
  if (!ctx) throw new Error("StaffProfileProvider missing");
  return ctx;
}

export function StaffProfileProvider({ children }) {
  const [profile, setProfile] = useState(null);
  const [staffPhotoUrl, setStaffPhotoUrl] = useState(null);
  const [branchPhotoUrl, setBranchPhotoUrl] = useState(null);
  const [photoTick, setPhotoTick] = useState(0);

  const reload = useCallback(async () => {
    const [orgRes, profileRes] = await Promise.allSettled([
      fetchStaffBranches(),
      fetchBranchProfile(),
    ]);
    const org = orgRes.status === "fulfilled" ? orgRes.value : null;
    const loaded = profileRes.status === "fulfilled" ? profileRes.value : null;
    if (!loaded && profileRes.status === "rejected") {
      const reason = profileRes.reason;
      toast.error(reason instanceof Error ? reason.message : "Profile failed", {
        id: "branch-profile",
      });
    }
    if (!org && !loaded) {
      const reason = profileRes.reason || orgRes.reason;
      throw reason instanceof Error ? reason : new Error("Profile failed");
    }
    const next = mergeProfile(loaded, org);
    setProfile(next);
    return next;
  }, []);

  useEffect(() => {
    let alive = true;
    reload().catch((err) => {
      if (alive) toast.error(err.message || "Profile failed");
    });
    return () => {
      alive = false;
    };
  }, [reload]);

  useEffect(() => {
    if (!profile) {
      setStaffPhotoUrl(null);
      return undefined;
    }
    let alive = true;
    let url = null;
    fetchAuthedBlob("/api/v1/photo/for/staff/me").then((next) => {
      if (!alive) {
        if (next) URL.revokeObjectURL(next);
        return;
      }
      url = next;
      setStaffPhotoUrl(next);
    });
    return () => {
      alive = false;
      if (url) URL.revokeObjectURL(url);
    };
  }, [profile != null, photoTick]);

  useEffect(() => {
    if (!profile?.branchId) {
      setBranchPhotoUrl(null);
      return undefined;
    }
    let alive = true;
    let url = null;
    fetchAuthedBlob(`/api/v1/photo/for/branch/get/${profile.branchId}`).then((next) => {
      if (!alive) {
        if (next) URL.revokeObjectURL(next);
        return;
      }
      url = next;
      setBranchPhotoUrl(next);
    });
    return () => {
      alive = false;
      if (url) URL.revokeObjectURL(url);
    };
  }, [profile?.branchId, photoTick]);

  const run = useCallback(async (action) => {
    const next = await action();
    setProfile(next);
    return next;
  }, []);

  const value = {
    profile,
    staffPhotoUrl,
    branchPhotoUrl,
    reload,
    saveBranch: (body) => run(() => patchBranchProfile(body)),
    saveStaffName: (body) => run(() => patchStaffName(body)),
    addGood: (name) => run(() => addBranchGood(name)),
    removeGood: (id) => run(() => deleteBranchGood(id)),
    addHeading: (body) => run(() => addBrandModelService(body)),
    removeHeading: (id) => run(() => deleteBrandModelService(id)),
    addModel: (serviceId, body) => run(() => addBrandModel(serviceId, body)),
    saveModel: (serviceId, modelId, body) => run(() => updateBrandModel(serviceId, modelId, body)),
    removeModel: (serviceId, modelId) => run(() => deleteBrandModel(serviceId, modelId)),
    uploadBranch: async (file) => {
      await uploadBranchPhoto(file);
      setProfile((prev) => (prev ? { ...prev, hasPhoto: true } : prev));
      setPhotoTick((n) => n + 1);
    },
    uploadStaff: async (file) => {
      await uploadStaffPhoto(file);
      setProfile((prev) => (prev ? { ...prev, hasStaffPhoto: true } : prev));
      setPhotoTick((n) => n + 1);
    },
  };

  return <StaffProfileContext.Provider value={value}>{children}</StaffProfileContext.Provider>;
}
