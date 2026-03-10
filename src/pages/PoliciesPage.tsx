// src/pages/PoliciesPage.tsx

import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { AlertTriangle, RefreshCcw, Save, Settings2 } from 'lucide-react';
import { toast } from 'sonner';
import Badge from '@/components/ui/Badge';
import Button from '@/components/ui/Button';
import InlineAlert from '@/components/feedback/InlineAlert';
import PageSectionLoader from '@/components/feedback/PageSectionLoader';
import {
    getPolicies,
    updatePolicies,
    type PolicyItem,
    type PolicyValue,
    type PoliciesListResponse,
} from '@/lib/api/policiesApi';
import { hasPermission } from '@/lib/permissions';
import useAuthStore from '@/lib/store/authStore';
import useCapabilitiesStore from '@/lib/store/capabilitiesStore';

function formatGroupLabel(group: string): string {
    return group
        .replace(/_/g, ' ')
        .replace(/\b\w/g, (char) => char.toUpperCase());
}

function formatRules(rules: unknown): string {
    if (!rules) return '-';
    if (Array.isArray(rules)) return rules.join(', ');
    if (typeof rules === 'object') {
        return Object.entries(rules)
            .map(([k, v]) => `${k}:${v}`)
            .join(', ');
    }
    return String(rules);
}

function normalizeDisplayValue(value: PolicyValue, redacted: boolean): string {
    if (redacted) {
        return 'Hidden by backend';
    }

    if (value === null) {
        return 'null';
    }

    if (Array.isArray(value)) {
        return value.length > 0 ? value.join(', ') : '[]';
    }

    if (typeof value === 'boolean') {
        return value ? 'true' : 'false';
    }

    return String(value);
}

function hasDraftValue(drafts: Record<string, PolicyValue>, key: string): boolean {
    return Object.prototype.hasOwnProperty.call(drafts, key);
}

function parseArrayDraft(raw: string, currentValue: PolicyValue): PolicyValue {
    const lines = raw
        .split('\n')
        .map((line) => line.trim())
        .filter(Boolean);

    if (!Array.isArray(currentValue) || currentValue.length === 0) {
        return lines;
    }

    const sample = currentValue[0];

    if (typeof sample === 'number') {
        return lines
            .map((line) => Number(line))
            .filter((num) => Number.isFinite(num));
    }

    if (typeof sample === 'boolean') {
        return lines
            .map((line) => line.toLowerCase())
            .filter((line) => ['true', 'false', '1', '0'].includes(line))
            .map((line) => line === 'true' || line === '1');
    }

    return lines;
}

const CONCURRENT_CONFLICT_CODES = new Set<string>([
    'PRECONDITION_FAILED',
    'POLICY_CONFLICT',
    'POLICY_VERSION_MISMATCH',
    'VERSION_CONFLICT',
]);

function isConcurrentConflictCode(code: string): boolean {
    return CONCURRENT_CONFLICT_CODES.has(code);
}

const PoliciesPage: React.FC = () => {
    const permissions = useAuthStore((state) => state.permissions);
    const policyCenterDegraded = useCapabilitiesStore((state) => state.policyCenterDegraded);

    const [groups, setGroups] = useState<PoliciesListResponse['groups']>({});
    const [policyVersion, setPolicyVersion] = useState<number | null>(null);
    const [degraded, setDegraded] = useState(false);
    const [etag, setEtag] = useState<string | null>(null);
    const [drafts, setDrafts] = useState<Record<string, PolicyValue>>({});
    const [conflictMessage, setConflictMessage] = useState<string | null>(null);

    const [isLoading, setIsLoading] = useState(true);
    const [isSaving, setIsSaving] = useState(false);

    const canManagePolicies = hasPermission(permissions, 'admin.policies.manage');

    const loadPolicies = useCallback(async () => {
        setIsLoading(true);

        try {
            const result = await getPolicies();

            if (!result.ok) {
                toast.error(result.error.message || 'Unable to load policies.');
                return;
            }

            setGroups(result.data.groups);
            setPolicyVersion(result.data.policy_version);
            setDegraded(result.data.degraded);
            setEtag(result.etag ?? null);
            setDrafts({});
            setConflictMessage(null);
        } finally {
            setIsLoading(false);
        }
    }, []);

    useEffect(() => {
        void loadPolicies();
    }, [loadPolicies]);

    const sortedGroups = useMemo(
        () => Object.entries(groups).sort(([a], [b]) => a.localeCompare(b)),
        [groups],
    );

    const dirtyCount = useMemo(() => Object.keys(drafts).length, [drafts]);

    const handleSave = async () => {
        if (!canManagePolicies || dirtyCount === 0) {
            return;
        }

        if (!etag) {
            toast.error('Unable to save safely: missing policy version token. Refresh and try again.');
            return;
        }

        setIsSaving(true);

        try {
            const result = await updatePolicies(drafts, etag);

            if (!result.ok) {
                if (isConcurrentConflictCode(result.error.code)) {
                    setConflictMessage(
                        result.error.message ||
                        'Policies changed on the server while you were editing.',
                    );
                    toast.error('Update conflict detected. Reload latest policies before saving again.');
                    return;
                }
                toast.error(result.error.message || 'Unable to update policies.');
                return;
            }

            toast.success('Policies updated successfully.');
            await loadPolicies();
        } finally {
            setIsSaving(false);
        }
    };

    const renderEditableField = (policy: PolicyItem) => {
        const key = policy.key;
        const redacted = policy.meta.redacted || policy.meta.sensitive;
        const draftExists = hasDraftValue(drafts, key);
        const currentValue = policy.value;
        const draftValue = draftExists ? drafts[key] : undefined;
        const effectiveValue = draftExists ? draftValue : currentValue;

        switch (policy.meta.type) {
            case 'boolean': {
                const checked = typeof effectiveValue === 'boolean'
                    ? effectiveValue
                    : String(effectiveValue).toLowerCase() === 'true';

                return (
                    <label className="flex items-center gap-3">
                        <input
                            type="checkbox"
                            checked={checked}
                            onChange={(event) => {
                                setDrafts((prev) => ({
                                    ...prev,
                                    [key]: event.target.checked,
                                }));
                                setConflictMessage(null);
                            }}
                            className="h-4 w-4 accent-[#C9A84C]"
                        />
                        <span className="text-sm text-[#F0EDE6]">
                            {checked ? 'Enabled' : 'Disabled'}
                        </span>
                    </label>
                );
            }

            case 'integer': {
                const displayValue = draftExists
                    ? draftValue === null ? '' : String(draftValue)
                    : redacted || currentValue === null ? '' : String(currentValue);

                return (
                    <input
                        type="number"
                        value={displayValue}
                        onChange={(event) => {
                            const raw = event.target.value.trim();
                            if (raw === '') {
                                setDrafts((prev) => ({ ...prev, [key]: null }));
                                setConflictMessage(null);
                                return;
                            }
                            
                            const parsed = Number.parseInt(raw, 10);
                            if (!Number.isNaN(parsed)) {
                                setDrafts((prev) => ({
                                    ...prev,
                                    [key]: parsed,
                                }));
                                setConflictMessage(null);
                            }
                        }}
                        placeholder={redacted ? 'Current value hidden' : ''}
                        className="kf-input"
                    />
                );
            }

            case 'array': {
                const displayValue = draftExists
                    ? Array.isArray(draftValue) ? draftValue.join('\n') : ''
                    : redacted ? '' : Array.isArray(currentValue) ? currentValue.join('\n') : '';

                return (
                    <textarea
                        value={displayValue}
                        onChange={(event) => {
                            setDrafts((prev) => ({
                                ...prev,
                                [key]: parseArrayDraft(event.target.value, currentValue),
                            }));
                            setConflictMessage(null);
                        }}
                        rows={5}
                        placeholder={redacted ? 'Current value hidden. Enter one item per line.' : 'One item per line'}
                        className="kf-input min-h-[120px] resize-y"
                    />
                );
            }

            default: {
                const displayValue = draftExists
                    ? draftValue === null ? '' : String(draftValue)
                    : redacted || currentValue === null ? '' : String(currentValue);

                return (
                    <input
                        type="text"
                        value={displayValue}
                        onChange={(event) => {
                            setDrafts((prev) => ({
                                ...prev,
                                [key]: event.target.value,
                            }));
                            setConflictMessage(null);
                        }}
                        placeholder={redacted ? 'Current value hidden' : ''}
                        className="kf-input"
                    />
                );
            }
        }
    };

    return (
        <div className="space-y-6">
            <div className="flex flex-col gap-4 md:flex-row md:items-start md:justify-between">
                <div className="flex items-center gap-3">
                    <Settings2 size={28} className="text-[#C9A84C]" />
                    <div>
                        <h1 className="text-3xl font-bold text-[#F0EDE6]">Policy Center</h1>
                        <p className="mt-2 text-sm text-[#7A8394]">
                            Runtime configuration exposed by the Kaan Core policy engine.
                        </p>
                    </div>
                </div>

                <div className="flex flex-wrap gap-3">
                    <Button
                        variant="outline-gold"
                        onClick={() => void loadPolicies()}
                        disabled={isLoading || isSaving}
                    >
                        <RefreshCcw size={16} className="mr-2" />
                        Refresh
                    </Button>

                    <Button
                        variant="gold"
                        onClick={() => void handleSave()}
                        disabled={!canManagePolicies || dirtyCount === 0 || isSaving || !etag}
                    >
                        <Save size={16} className="mr-2" />
                        {isSaving ? 'Saving...' : 'Save Changes'}
                    </Button>
                </div>
            </div>

            {!canManagePolicies && (
                <InlineAlert
                    variant="info"
                    title="Read-only access"
                    message="Your session has view permission, but not manage permission. Policy editing is disabled."
                />
            )}

            {(degraded || policyCenterDegraded) && (
                <InlineAlert
                    variant="warning"
                    title="Policy Center is degraded"
                    message="Backend reported degraded/fallback mode. Validate critical policy behavior carefully."
                />
            )}

            {conflictMessage && (
                <InlineAlert
                    variant="error"
                    title="Concurrent update conflict"
                    message={`${conflictMessage} Reload latest policies to reconcile your edits.`}
                />
            )}

            <div className="glass-card border-[#C9A84C]/20 p-5">
                <div className="flex flex-col gap-2 md:flex-row md:items-center md:justify-between">
                    <p className="text-sm text-[#7A8394]">
                        Policy version: <span className="font-medium text-[#F0EDE6]">{policyVersion ?? '-'}</span>
                    </p>
                    <p className="text-sm text-[#7A8394]">
                        Pending changes: <span className="font-medium text-[#F0EDE6]">{dirtyCount}</span>
                    </p>
                </div>
            </div>

            {isLoading ? (
                <div className="glass-card border-[#C9A84C]/20 p-8">
                    <PageSectionLoader message="Loading policies..." />
                </div>
            ) : sortedGroups.length === 0 ? (
                <InlineAlert
                    variant="info"
                    title="No policies available"
                    message="The backend returned no policy groups for this environment."
                />
            ) : (
                <div className="space-y-8">
                    {sortedGroups.map(([groupName, items]) => (
                        <section key={groupName} className="space-y-4">
                            <div>
                                <h2 className="text-2xl font-semibold text-[#F0EDE6]">
                                    {formatGroupLabel(groupName)}
                                </h2>
                                <p className="mt-1 text-sm text-[#7A8394]">
                                    {items.length} polic{items.length === 1 ? 'y' : 'ies'} in this group
                                </p>
                            </div>

                            <div className="grid gap-4 xl:grid-cols-2">
                                {items.map((policy) => {
                                    const redacted = policy.meta.redacted || policy.meta.sensitive;
                                    const isDirty = hasDraftValue(drafts, policy.key);
                                    const canEditThisPolicy = policy.meta.editable && canManagePolicies;

                                    return (
                                        <div key={policy.key} className="rounded-2xl border border-[#C9A84C]/15 bg-[#0B1015] p-5">
                                            <div className="flex flex-wrap items-center gap-2">
                                                <h3 className="break-all text-base font-semibold text-[#F0EDE6]">
                                                    {policy.key}
                                                </h3>
                                                <Badge variant="info">{policy.meta.type}</Badge>
                                                <Badge variant="inactive">{policy.meta.source}</Badge>
                                                {!policy.meta.editable && <Badge variant="warning">Read Only</Badge>}
                                                {policy.meta.sensitive && <Badge variant="warning">Sensitive</Badge>}
                                                {policy.meta.redacted && <Badge variant="warning">Redacted</Badge>}
                                                {isDirty && <Badge variant="active">Changed</Badge>}
                                            </div>

                                            <p className="mt-3 text-sm leading-6 text-[#7A8394]">
                                                {policy.meta.description || 'No description available.'}
                                            </p>

                                            <div className="mt-3 grid gap-2 text-xs text-[#7A8394] md:grid-cols-2">
                                                <p><span className="text-[#F0EDE6]">Group:</span> {formatGroupLabel(policy.meta.group)}</p>
                                                <p><span className="text-[#F0EDE6]">Rules:</span> {formatRules(policy.meta.rules)}</p>
                                                <p><span className="text-[#F0EDE6]">Editable:</span> {policy.meta.editable ? 'Yes' : 'No'}</p>
                                                <p><span className="text-[#F0EDE6]">Set:</span> {policy.meta.is_set ? 'Yes' : 'No'}</p>
                                            </div>

                                            <div className="mt-5">
                                                <label className="mb-2 block text-sm font-medium text-[#F0EDE6]">
                                                    {canEditThisPolicy ? 'Value' : 'Current Value'}
                                                </label>
                                                {canEditThisPolicy ? (
                                                    renderEditableField(policy)
                                                ) : (
                                                    <div className="rounded-xl border border-[#C9A84C]/15 bg-[#080C10] px-4 py-3 text-sm text-[#F0EDE6]">
                                                        {normalizeDisplayValue(policy.value, redacted)}
                                                    </div>
                                                )}
                                            </div>
                                        </div>
                                    );
                                })}
                            </div>
                        </section>
                    ))}
                </div>
            )}

            {!etag && (
                <div className="glass-card border-[#C9A84C]/20 bg-[#080C10]/35 p-4">
                    <div className="flex items-start gap-3">
                        <AlertTriangle className="mt-0.5 text-amber-400" size={18} />
                        <p className="text-sm leading-6 text-[#7A8394]">
                            Missing policy version token from backend response. Safe updates are disabled until refresh succeeds.
                        </p>
                    </div>
                </div>
            )}
        </div>
    );
};

export default PoliciesPage;
