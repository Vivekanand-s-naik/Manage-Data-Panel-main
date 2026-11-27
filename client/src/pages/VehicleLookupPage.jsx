import React, { useEffect, useState, useRef } from "react";
import {
  Search,
  RotateCcw,
  CarFront,
  UserRound,
  Phone,
  Mail,
  Building2,
  Briefcase,
  Hospital,
  Tag,
  Calendar,
  AlertTriangle,
  SearchX,
  Loader2,
  Lock,
  LogOut,
  CheckCircle2,
  AlertCircle
} from "lucide-react";
import api, {
  getStoredAccessPassword,
  setStoredAccessPassword
} from "../services/api.js";

const normalizeInputPlate = (value) =>
  String(value ?? "")
    .toUpperCase()
    .replace(/[^A-Z0-9]/g, "");

export default function VehicleLookupPage() {
  const [query, setQuery] = useState("");
  const [loading, setLoading] = useState(false);
  const [lookupResult, setLookupResult] = useState(null);
  const [notFoundPlate, setNotFoundPlate] = useState("");
  const [validationError, setValidationError] = useState("");

  // Access password gate state
  const [authChecking, setAuthChecking] = useState(true);
  const [passwordRequired, setPasswordRequired] = useState(false);
  const [isAuthenticated, setIsAuthenticated] = useState(true);
  const [passwordInput, setPasswordInput] = useState("");
  const [authError, setAuthError] = useState("");
  const [verifyingAuth, setVerifyingAuth] = useState(false);

  const inputRef = useRef(null);

  useEffect(() => {
    const checkAuth = async () => {
      try {
        const res = await api.get("/auth/status");
        setPasswordRequired(Boolean(res.passwordRequired));
        setIsAuthenticated(Boolean(res.authenticated));
      } catch {
        setIsAuthenticated(true);
      } finally {
        setAuthChecking(false);
      }
    };
    checkAuth();
  }, []);

  const handlePasswordSubmit = async (e) => {
    e.preventDefault();
    const trimmed = passwordInput.trim();
    if (!trimmed) {
      setAuthError("Please enter the access password.");
      return;
    }

    setVerifyingAuth(true);
    setAuthError("");
    try {
      await api.post("/auth/verify", { password: trimmed });
      setStoredAccessPassword(trimmed);
      setIsAuthenticated(true);
      setPasswordInput("");
    } catch (err) {
      setAuthError(err.message || "Invalid access password.");
    } finally {
      setVerifyingAuth(false);
    }
  };

  const handleLockSession = () => {
    setStoredAccessPassword("");
    setIsAuthenticated(false);
    setLookupResult(null);
    setNotFoundPlate("");
    setValidationError("");
    setQuery("");
  };

  const handleSearch = async (e) => {
    e?.preventDefault();

    const trimmedQuery = query.trim();
    const normalized = normalizeInputPlate(trimmedQuery);

    if (!trimmedQuery || !normalized) {
      setValidationError("Please enter a vehicle registration number to search.");
      setLookupResult(null);
      setNotFoundPlate("");
      inputRef.current?.focus();
      return;
    }

    setLoading(true);
    setValidationError("");
    setLookupResult(null);
    setNotFoundPlate("");

    try {
      const response = await api.get(
        `/vehicles/lookup/${encodeURIComponent(trimmedQuery)}`
      );
      setLookupResult(response.data);
    } catch (err) {
      if (err.status === 401) {
        setStoredAccessPassword("");
        setPasswordRequired(true);
        setIsAuthenticated(false);
        setAuthError("Session expired or access password required.");
      } else if (err.status === 404) {
        setNotFoundPlate(normalized);
      } else {
        setValidationError(
          err.message || "Unable to complete search. Please check your connection and try again."
        );
      }
    } finally {
      setLoading(false);
    }
  };

  const handleClear = () => {
    setQuery("");
    setLookupResult(null);
    setNotFoundPlate("");
    setValidationError("");
    inputRef.current?.focus();
  };

  if (authChecking) {
    return (
      <div className="flex flex-col items-center justify-center py-20 text-slate-500">
        <Loader2 className="w-8 h-8 animate-spin text-emerald-700 mb-3" />
        <p className="text-sm font-medium">Initializing Vehicle Lookup System...</p>
      </div>
    );
  }

  // Render Password Gate if server requires ACCESS_PASSWORD and user is not authenticated
  if (passwordRequired && !isAuthenticated) {
    return (
      <div className="max-w-md mx-auto mt-8 bg-white rounded-2xl border border-slate-200 shadow-sm p-6 sm:p-8">
        <div className="w-12 h-12 rounded-2xl bg-emerald-50 text-emerald-700 flex items-center justify-center mb-4">
          <Lock className="w-6 h-6" />
        </div>
        <h1 className="text-xl font-bold text-slate-900">Authorized Access Required</h1>
        <p className="text-sm text-slate-600 mt-1.5">
          This internal Vehicle Number Lookup System is protected. Enter the authorized access password to continue.
        </p>

        <form onSubmit={handlePasswordSubmit} className="mt-6 space-y-4">
          <div>
            <label
              htmlFor="access-password"
              className="block text-xs font-semibold uppercase tracking-wider text-slate-600 mb-1.5"
            >
              Access Password
            </label>
            <input
              id="access-password"
              type="password"
              value={passwordInput}
              onChange={(e) => setPasswordInput(e.target.value)}
              placeholder="Enter access password"
              autoFocus
              className="w-full rounded-xl border border-slate-300 px-4 py-3 text-sm outline-none focus:ring-2 focus:ring-emerald-600/20 focus:border-emerald-600"
            />
          </div>

          {authError && (
            <div className="rounded-xl bg-rose-50 border border-rose-200 px-3.5 py-2.5 text-xs font-medium text-rose-700 flex items-center gap-2">
              <AlertCircle className="w-4 h-4 shrink-0" />
              <span>{authError}</span>
            </div>
          )}

          <button
            type="submit"
            disabled={verifyingAuth}
            className="w-full inline-flex items-center justify-center gap-2 rounded-xl bg-emerald-700 hover:bg-emerald-800 disabled:opacity-60 text-white font-semibold px-5 py-3 text-sm transition-colors"
          >
            {verifyingAuth ? (
              <>
                <Loader2 className="w-4 h-4 animate-spin" />
                <span>Verifying...</span>
              </>
            ) : (
              <span>Unlock Lookup System</span>
            )}
          </button>
        </form>
      </div>
    );
  }

  const recordsToDisplay = lookupResult?.records?.length
    ? lookupResult.records
    : lookupResult
    ? [
        {
          vehicleInfo: lookupResult.vehicleInfo,
          ownerInfo: lookupResult.ownerInfo,
          additionalInfo: lookupResult.additionalInfo
        }
      ]
    : [];

  return (
    <div className="space-y-6">
      {/* Page Title & Short Description */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-bold text-slate-900 tracking-tight">
            Vehicle Number Lookup System
          </h1>
          <p className="text-sm sm:text-base text-slate-600 mt-1.5">
            Enter a registered campus vehicle number to retrieve employee owner and parking sticker details.
          </p>
        </div>

        {passwordRequired && getStoredAccessPassword() && (
          <button
            type="button"
            onClick={handleLockSession}
            className="self-start sm:self-auto inline-flex items-center gap-1.5 rounded-xl border border-slate-300 bg-white hover:bg-slate-50 px-3.5 py-2 text-xs font-semibold text-slate-700 transition-colors"
          >
            <LogOut className="w-3.5 h-3.5" />
            <span>Lock Session</span>
          </button>
        )}
      </div>

      {/* Search Card */}
      <section className="bg-white rounded-2xl border border-slate-200 shadow-sm p-5 sm:p-7">
        <form onSubmit={handleSearch} noValidate>
          <label
            htmlFor="vehicle-reg-input"
            className="block text-sm font-semibold text-slate-800 mb-2"
          >
            Vehicle Registration Number
          </label>

          <div className="flex flex-col sm:flex-row gap-3">
            <div className="relative flex-1">
              <input
                ref={inputRef}
                id="vehicle-reg-input"
                type="text"
                value={query}
                onChange={(e) => {
                  setQuery(e.target.value);
                  if (validationError) setValidationError("");
                }}
                placeholder="e.g. KA19AB1234 or KA 19 AB 1234"
                aria-label="Vehicle registration number"
                className="w-full rounded-xl border border-slate-300 bg-white px-4 py-3.5 text-base sm:text-lg font-semibold tracking-wider uppercase text-slate-900 placeholder:text-slate-400 placeholder:font-normal placeholder:tracking-normal placeholder:normal-case outline-none focus:ring-2 focus:ring-emerald-600/20 focus:border-emerald-600 transition-all"
              />
            </div>

            <div className="flex gap-2.5">
              <button
                type="submit"
                disabled={loading}
                className="flex-1 sm:flex-initial inline-flex items-center justify-center gap-2 rounded-xl bg-emerald-700 hover:bg-emerald-800 disabled:opacity-60 text-white font-semibold px-6 py-3.5 text-sm sm:text-base shadow-xs transition-colors"
              >
                {loading ? (
                  <>
                    <Loader2 className="w-4 h-4 animate-spin" />
                    <span>Searching...</span>
                  </>
                ) : (
                  <>
                    <Search className="w-4 h-4" />
                    <span>Search</span>
                  </>
                )}
              </button>

              <button
                type="button"
                onClick={handleClear}
                disabled={loading && !query}
                className="inline-flex items-center justify-center gap-1.5 rounded-xl border border-slate-300 bg-white hover:bg-slate-50 text-slate-700 font-semibold px-4 py-3.5 text-sm sm:text-base transition-colors"
              >
                <RotateCcw className="w-4 h-4" />
                <span>Clear</span>
              </button>
            </div>
          </div>

          <p className="text-xs text-slate-500 mt-2.5">
            Spaces, hyphens, and letter case are normalized automatically (e.g.,{" "}
            <code className="bg-slate-100 px-1.5 py-0.5 rounded text-slate-700 font-mono">
              KA 19 MG 3661
            </code>
            ,{" "}
            <code className="bg-slate-100 px-1.5 py-0.5 rounded text-slate-700 font-mono">
              ka-19-mg-3661
            </code>
            , and{" "}
            <code className="bg-slate-100 px-1.5 py-0.5 rounded text-slate-700 font-mono">
              KA19MG3661
            </code>{" "}
            match the same vehicle).
          </p>

          {validationError && (
            <div
              role="alert"
              className="mt-4 rounded-xl bg-amber-50 border border-amber-200 px-4 py-3 text-sm text-amber-800 flex items-center gap-2.5"
            >
              <AlertCircle className="w-4 h-4 shrink-0 text-amber-600" />
              <span className="font-medium">{validationError}</span>
            </div>
          )}
        </form>
      </section>

      {/* Loading Indicator */}
      {loading && (
        <div
          role="status"
          className="bg-white rounded-2xl border border-slate-200 shadow-sm p-10 text-center"
        >
          <Loader2 className="w-8 h-8 animate-spin text-emerald-700 mx-auto mb-3" />
          <p className="text-base font-semibold text-slate-800">
            Searching vehicle registration records...
          </p>
          <p className="text-xs text-slate-500 mt-1">
            Checking both primary (Vehicle 1) and secondary (Vehicle 2) registrations.
          </p>
        </div>
      )}

      {/* No-Result Message ("Vehicle Not Found") */}
      {!loading && notFoundPlate && (
        <section
          aria-live="polite"
          className="bg-white rounded-2xl border border-rose-200 shadow-sm p-6 sm:p-8 text-center"
        >
          <div className="w-12 h-12 rounded-2xl bg-rose-50 text-rose-600 flex items-center justify-center mx-auto mb-3">
            <SearchX className="w-6 h-6" />
          </div>
          <h2 className="text-xl font-bold text-slate-900">Vehicle Not Found</h2>
          <p className="text-sm text-slate-600 mt-1.5 max-w-md mx-auto">
            No matching vehicle record was found for registration number{" "}
            <span className="font-mono font-bold text-slate-900 bg-slate-100 px-2 py-0.5 rounded">
              {notFoundPlate}
            </span>{" "}
            in the campus employee parking registry.
          </p>
        </section>
      )}

      {/* Vehicle Details Section */}
      {!loading && lookupResult && (
        <div className="space-y-5" aria-live="polite">
          {/* Duplicate Registration Warning Banner */}
          {lookupResult.isDuplicate && (
            <div
              role="alert"
              className="rounded-2xl bg-amber-50 border border-amber-300 p-4 sm:p-5 flex items-start gap-3.5 text-amber-900 shadow-xs"
            >
              <AlertTriangle className="w-5 h-5 text-amber-600 shrink-0 mt-0.5" />
              <div className="text-sm">
                <p className="font-bold text-amber-950">
                  Duplicate Registration Number Detected ({lookupResult.duplicateCount} Matches)
                </p>
                <p className="mt-1 text-amber-800 leading-relaxed">
                  {lookupResult.duplicateMessage}
                </p>
              </div>
            </div>
          )}

          {recordsToDisplay.map((record, index) => (
            <VehicleRecordCard
              key={`${record.vehicleInfo?.registrationNumber || "veh"}-${index}`}
              record={record}
              index={index}
              totalRecords={recordsToDisplay.length}
            />
          ))}
        </div>
      )}
    </div>
  );
}

/**
 * Displays a single matched Vehicle + Owner + Additional Info record.
 * Only renders fields that contain non-empty values.
 */
function VehicleRecordCard({ record, index, totalRecords }) {
  const { vehicleInfo = {}, ownerInfo = {}, additionalInfo = {} } = record;

  const vehicleFields = [
    {
      label: "Registration Number",
      value: vehicleInfo.registrationNumber,
      icon: CarFront,
      mono: true
    },
    {
      label: "Vehicle Type",
      value: vehicleInfo.vehicleType,
      icon: Tag
    }
  ].filter((field) => Boolean(field.value && String(field.value).trim()));

  const ownerFields = [
    {
      label: "Full Name",
      value: ownerInfo.fullName,
      icon: UserRound
    },
    {
      label: "Contact Number",
      value: ownerInfo.contactNumber,
      icon: Phone,
      isPhone: true
    },
    {
      label: "Email ID",
      value: ownerInfo.email,
      icon: Mail,
      isEmail: true
    },
    {
      label: "Department",
      value: ownerInfo.department,
      icon: Building2
    },
    {
      label: "Designation",
      value: ownerInfo.designation,
      icon: Briefcase
    },
    {
      label: "Hospital/College Name",
      value: ownerInfo.hospitalOrCollege,
      icon: Hospital
    }
  ].filter((field) => Boolean(field.value && String(field.value).trim()));

  const additionalFields = [
    {
      label: "Sticker Placed Status",
      value: additionalInfo.stickerPlaced,
      icon: CheckCircle2
    },
    {
      label: "Sticker Removed Status",
      value: additionalInfo.stickerRemoved,
      icon: AlertCircle
    },
    {
      label: "Registration Date",
      value: additionalInfo.registrationDate,
      icon: Calendar
    }
  ].filter((field) => Boolean(field.value && String(field.value).trim()));

  return (
    <section className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
      {/* Top Banner */}
      <div className="bg-emerald-800 text-white px-5 sm:px-7 py-4 flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-emerald-700/80 flex items-center justify-center shrink-0">
            <CarFront className="w-5 h-5 text-emerald-100" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <span className="text-xs font-semibold uppercase tracking-wider text-emerald-200">
                Matched Vehicle Record
              </span>
              {totalRecords > 1 && (
                <span className="text-xs font-bold bg-amber-400 text-slate-950 px-2 py-0.5 rounded-full">
                  Entry {index + 1} of {totalRecords}
                </span>
              )}
            </div>
            <h2 className="text-xl sm:text-2xl font-bold tracking-wider font-mono mt-0.5">
              {vehicleInfo.registrationNumber}
            </h2>
          </div>
        </div>

        <div className="flex items-center gap-2">
          {vehicleInfo.vehicleSlot && (
            <span className="text-xs font-semibold bg-emerald-900/90 border border-emerald-600/60 text-emerald-100 px-3 py-1 rounded-full">
              {vehicleInfo.vehicleSlot}
            </span>
          )}
          {vehicleInfo.vehicleType && (
            <span className="text-xs font-semibold bg-white/15 text-white px-3 py-1 rounded-full">
              {vehicleInfo.vehicleType}
            </span>
          )}
        </div>
      </div>

      {/* Details Body */}
      <div className="p-5 sm:p-7 space-y-6">
        {/* 1. Vehicle Information */}
        {vehicleFields.length > 0 && (
          <div>
            <h3 className="text-xs font-bold uppercase tracking-wider text-slate-500 border-b border-slate-100 pb-2 mb-4">
              Vehicle Information
            </h3>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              {vehicleFields.map((item) => (
                <DetailItem key={item.label} {...item} />
              ))}
            </div>
          </div>
        )}

        {/* 2. Owner Information */}
        {ownerFields.length > 0 && (
          <div>
            <h3 className="text-xs font-bold uppercase tracking-wider text-slate-500 border-b border-slate-100 pb-2 mb-4">
              Owner Information
            </h3>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
              {ownerFields.map((item) => (
                <DetailItem key={item.label} {...item} />
              ))}
            </div>
          </div>
        )}

        {/* 3. Additional Information */}
        {additionalFields.length > 0 && (
          <div>
            <h3 className="text-xs font-bold uppercase tracking-wider text-slate-500 border-b border-slate-100 pb-2 mb-4">
              Additional Information
            </h3>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              {additionalFields.map((item) => (
                <DetailItem key={item.label} {...item} />
              ))}
            </div>
          </div>
        )}
      </div>
    </section>
  );
}

function DetailItem({ icon: Icon, label, value, mono, isPhone, isEmail }) {
  return (
    <div className="flex items-start gap-3 p-3.5 rounded-xl bg-slate-50/80 border border-slate-200/70">
      <div className="w-9 h-9 rounded-lg bg-emerald-50 text-emerald-700 flex items-center justify-center shrink-0 mt-0.5">
        <Icon className="w-4 h-4" />
      </div>
      <div className="min-w-0 flex-1">
        <p className="text-xs font-medium text-slate-500">{label}</p>
        {isPhone ? (
          <a
            href={`tel:${value}`}
            className="font-semibold text-slate-900 hover:text-emerald-700 mt-0.5 block break-words"
          >
            {value}
          </a>
        ) : isEmail ? (
          <a
            href={`mailto:${value}`}
            className="font-semibold text-slate-900 hover:text-emerald-700 mt-0.5 block break-all"
          >
            {value}
          </a>
        ) : (
          <p
            className={`font-semibold text-slate-900 mt-0.5 break-words ${
              mono ? "font-mono tracking-wider" : ""
            }`}
          >
            {value}
          </p>
        )}
      </div>
    </div>
  );
}
