import { createContext, useCallback, useContext, useEffect, useRef, useState } from "react";
import carcatFavicon from "@/assets/carcat-favicon.png";
import { toast } from "sonner";
import { useLang } from "./LanguageProvider";
import {
  addBrandModel,
  deleteBrandModel,
  updateBrandModel,
  fetchAuthedBlob,
  fetchBranchProfile,
  fetchStaffBranches,
  patchBranchProfile,
  patchStaffName,
  patchWorkingHours,
  uploadBranchBadge,
  uploadBranchPhoto,
  uploadStaffPhoto,
} from "@/lib/staff-catalog";
import { errorMessage } from "@/lib/utils";
import type {
  BranchProfile,
  BranchProfileBody,
  BrandModelBody,
  Organization,
  StaffNameBody,
  WorkingHoursBody,
} from "@/types/api";
import type { ReactNode } from "react";

interface StaffProfileContextValue {
  profile: BranchProfile | null;
  staffPhotoUrl: string | null;
  branchPhotoUrl: string | null;
  branchBadgeUrl: string | null;
  partnerPhotoUrl: string | null;
  logoReady: boolean;
  reload: () => Promise<BranchProfile>;
  saveBranch: (body: BranchProfileBody) => Promise<BranchProfile>;
  saveWorkingHours: (body: WorkingHoursBody) => Promise<BranchProfile>;
  saveStaffName: (body: StaffNameBody) => Promise<BranchProfile>;
  addModel: (serviceId: number, body: BrandModelBody) => Promise<BranchProfile>;
  saveModel: (serviceId: number, modelId: number, body: BrandModelBody) => Promise<BranchProfile>;
  removeModel: (serviceId: number, modelId: number) => Promise<BranchProfile>;
  uploadBranch: (file: File) => Promise<void>;
  uploadBadge: (file: File) => Promise<void>;
  uploadStaff: (file: File) => Promise<void>;
}

function setFavicon(href: string, type?: string) {
  if (typeof document === "undefined") return;
  let link = document.querySelector<HTMLLinkElement>("link[rel='icon']");
  if (!link) {
    link = document.createElement("link");
    link.rel = "icon";
    document.head.appendChild(link);
  }
  link.setAttribute("sizes", "64x64");
  link.type = type || "image/png";
  link.href = href;
}

function setBranchFavicon(src: string) {
  const img = new Image();
  img.onload = () => {
    const size = 64;
    const canvas = document.createElement("canvas");
    canvas.width = size;
    canvas.height = size;
    const ctx = canvas.getContext("2d")!;
    const probe = document.createElement("canvas");
    const maxSide = 160;
    const scale = Math.min(1, maxSide / Math.max(img.width, img.height));
    probe.width = Math.max(1, Math.round(img.width * scale));
    probe.height = Math.max(1, Math.round(img.height * scale));
    const pctx = probe.getContext("2d", { willReadFrequently: true })!;
    pctx.drawImage(img, 0, 0, probe.width, probe.height);
    let minX = probe.width;
    let minY = probe.height;
    let maxX = 0;
    let maxY = 0;
    try {
      const pixels = pctx.getImageData(0, 0, probe.width, probe.height).data;
      for (let y = 0; y < probe.height; y += 1) {
        for (let x = 0; x < probe.width; x += 1) {
          const i = (y * probe.width + x) * 4;
          const blank =
            pixels[i + 3] < 28 || (pixels[i] > 242 && pixels[i + 1] > 242 && pixels[i + 2] > 242);
          if (blank) continue;
          if (x < minX) minX = x;
          if (y < minY) minY = y;
          if (x > maxX) maxX = x;
          if (y > maxY) maxY = y;
        }
      }
    } catch {
      minX = 0;
      minY = 0;
      maxX = 0;
      maxY = 0;
    }
    if (maxX <= minX || maxY <= minY) {
      ctx.drawImage(img, 0, 0, size, size);
    } else {
      const bw = maxX - minX + 1;
      const bh = maxY - minY + 1;
      const side = Math.max(bw, bh) * 1.08;
      const sx = (minX + bw / 2 - side / 2) / scale;
      const sy = (minY + bh / 2 - side / 2) / scale;
      ctx.drawImage(img, sx, sy, side / scale, side / scale, 0, 0, size, size);
    }
    setFavicon(canvas.toDataURL("image/png"));
  };
  img.src = src;
}

function pickBranch(org: Organization | null, branchId: number | null | undefined) {
  const branches = org?.partner?.branches || [];
  if (branchId != null) {
    const match = branches.find((row) => row.id === branchId);
    if (match) return match;
  }
  return branches[0] || null;
}

function mergeProfile(profile: BranchProfile | null, org: Organization | null): BranchProfile {
  const branch = pickBranch(org, profile?.branchId);
  const staffRole = profile?.staffRole || org?.staffRole || "";
  return {
    ...(profile || {}),
    brandModelServices: profile?.brandModelServices || [],
    canUploadBranchPhoto: profile?.canUploadBranchPhoto ?? staffRole === "BRANCH_ADMIN",
    hasPhoto: profile?.hasPhoto ?? Boolean(branch?.photo),
    hasStaffPhoto: Boolean(profile?.hasStaffPhoto),
    branchId: profile?.branchId ?? branch?.id ?? null,
    completionMode:
      profile?.completionMode || (branch?.completionMode === "detailed" ? "detailed" : "webhook"),
    partnerId: org?.partner?.id ?? profile?.partnerId ?? null,
    name: profile?.name || branch?.name || "",
    instagram: profile?.instagram || branch?.instagram || "",
    contactEmail: profile?.contactEmail || branch?.contactEmail || "",
    staffName: profile?.staffName || org?.staffName || "",
    staffSurname: profile?.staffSurname || org?.staffSurname || "",
    staffRole,
  };
}

const StaffProfileContext = createContext<StaffProfileContextValue | null>(null);

export function useStaffProfile() {
  const ctx = useContext(StaffProfileContext);
  if (!ctx) throw new Error("StaffProfileProvider missing");
  return ctx;
}

export function StaffProfileProvider({ children }: { children: ReactNode }) {
  const { lang } = useLang();
  const [profile, setProfile] = useState<BranchProfile | null>(null);
  const [staffPhotoUrl, setStaffPhotoUrl] = useState<string | null>(null);
  const [branchPhotoUrl, setBranchPhotoUrl] = useState<string | null>(null);
  const [branchBadgeUrl, setBranchBadgeUrl] = useState<string | null>(null);
  const [branchPhotoReady, setBranchPhotoReady] = useState(false);
  const [partnerPhotoUrl, setPartnerPhotoUrl] = useState<string | null>(null);
  const [partnerPhotoReady, setPartnerPhotoReady] = useState(false);
  const [photoTick, setPhotoTick] = useState(0);

  const reload = useCallback(async () => {
    const [orgRes, profileRes] = await Promise.allSettled([
      fetchStaffBranches(),
      fetchBranchProfile(),
    ]);
    const org = orgRes.status === "fulfilled" ? orgRes.value : null;
    const loaded = profileRes.status === "fulfilled" ? profileRes.value : null;
    if (!loaded && profileRes.status === "rejected") {
      const reason: unknown = profileRes.reason;
      toast.error(reason instanceof Error ? reason.message : "Profile failed", {
        id: "branch-profile",
      });
    }
    if (!org && !loaded) {
      const failed = [profileRes, orgRes].find((res) => res.status === "rejected");
      const reason: unknown = failed?.reason;
      throw reason instanceof Error ? reason : new Error("Profile failed");
    }
    const next = mergeProfile(loaded, org);
    setProfile(next);
    return next;
  }, []);

  const skipLangReload = useRef(true);
  useEffect(() => {
    let alive = true;
    reload().catch((err) => {
      if (alive) toast.error(errorMessage(err) || "Profile failed");
    });
    return () => {
      alive = false;
    };
  }, [reload]);

  useEffect(() => {
    if (skipLangReload.current) {
      skipLangReload.current = false;
      return undefined;
    }
    let alive = true;
    reload().catch((err) => {
      if (alive) toast.error(errorMessage(err) || "Profile failed");
    });
    return () => {
      alive = false;
    };
  }, [lang, reload]);

  useEffect(() => {
    if (!profile) {
      setStaffPhotoUrl(null);
      return undefined;
    }
    let alive = true;
    let url: string | null = null;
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
    if (!profile) {
      setBranchPhotoUrl(null);
      setBranchPhotoReady(false);
      return undefined;
    }
    if (!profile.branchId) {
      setBranchPhotoUrl(null);
      setBranchPhotoReady(true);
      return undefined;
    }
    let alive = true;
    let url: string | null = null;
    setBranchPhotoReady(false);
    fetchAuthedBlob(`/api/v1/photo/for/branch/get/${profile.branchId}`).then((next) => {
      if (!alive) {
        if (next) URL.revokeObjectURL(next);
        return;
      }
      url = next;
      setBranchPhotoUrl(next);
      setBranchPhotoReady(true);
    });
    return () => {
      alive = false;
      if (url) URL.revokeObjectURL(url);
    };
  }, [profile != null, profile?.branchId, photoTick]);

  useEffect(() => {
    if (!profile?.branchId) {
      setBranchBadgeUrl(null);
      return undefined;
    }
    let alive = true;
    let url: string | null = null;
    fetchAuthedBlob(`/api/v1/photo/for/branch/badge-logo/get/${profile.branchId}`).then((next) => {
      if (!alive) {
        if (next) URL.revokeObjectURL(next);
        return;
      }
      url = next;
      setBranchBadgeUrl(next);
    });
    return () => {
      alive = false;
      if (url) URL.revokeObjectURL(url);
    };
  }, [profile != null, profile?.branchId, photoTick]);

  useEffect(() => {
    if (!branchPhotoReady) {
      setPartnerPhotoReady(false);
      return undefined;
    }
    if (branchPhotoUrl || !profile?.partnerId) {
      setPartnerPhotoUrl(null);
      setPartnerPhotoReady(true);
      return undefined;
    }
    let alive = true;
    let url: string | null = null;
    setPartnerPhotoReady(false);
    fetchAuthedBlob(`/api/v1/photo/for/partner/get/${profile.partnerId}`).then((next) => {
      if (!alive) {
        if (next) URL.revokeObjectURL(next);
        return;
      }
      url = next;
      setPartnerPhotoUrl(next);
      setPartnerPhotoReady(true);
    });
    return () => {
      alive = false;
      if (url) URL.revokeObjectURL(url);
    };
  }, [branchPhotoReady, branchPhotoUrl, profile?.partnerId, photoTick]);

  useEffect(() => {
    const ready = branchPhotoReady && (Boolean(branchPhotoUrl) || partnerPhotoReady);
    if (!ready) return undefined;
    const mark = branchPhotoUrl || partnerPhotoUrl;
    if (mark) setBranchFavicon(mark);
    else setBranchFavicon(carcatFavicon);
  }, [branchPhotoReady, branchPhotoUrl, partnerPhotoUrl, partnerPhotoReady]);

  const run = useCallback(async (action: () => Promise<BranchProfile>) => {
    const next = await action();
    setProfile((prev) => ({ ...next, partnerId: next.partnerId ?? prev?.partnerId ?? null }));
    return next;
  }, []);

  const value: StaffProfileContextValue = {
    profile,
    staffPhotoUrl,
    branchPhotoUrl,
    branchBadgeUrl,
    partnerPhotoUrl,
    logoReady: branchPhotoReady && (Boolean(branchPhotoUrl) || partnerPhotoReady),
    reload,
    saveBranch: (body) => run(() => patchBranchProfile(body)),
    saveWorkingHours: (body) => run(() => patchWorkingHours(body)),
    saveStaffName: (body) => run(() => patchStaffName(body)),
    addModel: (serviceId, body) => run(() => addBrandModel(serviceId, body)),
    saveModel: (serviceId, modelId, body) => run(() => updateBrandModel(serviceId, modelId, body)),
    removeModel: (serviceId, modelId) => run(() => deleteBrandModel(serviceId, modelId)),
    uploadBranch: async (file) => {
      await uploadBranchPhoto(file);
      setProfile((prev) => (prev ? { ...prev, hasPhoto: true } : prev));
      setPhotoTick((n) => n + 1);
    },
    uploadBadge: async (file) => {
      await uploadBranchBadge(file);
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
