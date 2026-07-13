"use client";

import { OrganigrammContextMenu } from "@/components/ui/ContextMenu";
import { ConfirmModal } from "@/components/organisms/ConfirmModal";
import { Modal } from "@/components/molecules/Modal";
import { Button } from "@/components/atoms/Button";
import { Input } from "@/components/atoms/Input";
import { AddressAutocomplete } from "@/components/molecules/AddressAutocomplete";
import { toast } from "@/hooks/useToast";
import { useSubTenant } from "@/contexts/SubTenantContext";
import { useTenant } from "@/contexts/TenantContext";
import { useAuth } from "@/hooks/useAuth";
import {
  createSubTenant,
  createHolding,
  createMandant,
  getHoldings,
  updateSubTenant,
  updateHolding,
  getDeleteTargets,
  deleteSubTenantWithSuccessor,
  deactivateTenant,
  type DeleteTarget,
  type Holding,
} from "@/lib/api/sub-tenants";
import { ROLES } from "@/lib/auth";
import * as Dialog from "@radix-ui/react-dialog";
import { Building2, GitBranch, Network, X } from "lucide-react";
import { ToggleSwitch } from "@/components/ui/ToggleSwitch";
import { useCallback, useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";

type NodeType = "holding" | "mandant" | "teilmandant";
type SubTenantType = "ambulant" | "wg" | "tagespflege" | "intensiv" | "sonstiges";

interface TreeNode {
  id: string;
  name: string;
  type: NodeType;
  status?: "active" | "inactive" | "draft";
  subTenantId?: string;
  holdingApiId?: string;
  children?: TreeNode[];
}

function StatusBadge({ status }: { status?: "active" | "inactive" | "draft" }) {
  if (!status || status === "active") return null;
  if (status === "draft") {
    return (
      <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-[4mm] font-semibold text-[8pt] bg-warning-100 text-warning-800 dark:bg-warning-900 dark:text-warning-200 flex-shrink-0">
        <span className="w-1.5 h-1.5 rounded-full bg-warning-500" />
        Entwurf
      </span>
    );
  }
  return (
    <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-[4mm] font-semibold text-[8pt] bg-gray-100 text-gray-800 dark:bg-gray-900 dark:text-gray-200 flex-shrink-0">
      <span className="w-1.5 h-1.5 rounded-full bg-gray-500" />
      Inaktiv
    </span>
  );
}

function canAddChild(parentType: NodeType, childType: NodeType): boolean {
  if (childType === "holding") {
    return parentType === "holding";
  }
  if (childType === "mandant") {
    return parentType === "holding";
  }
  if (childType === "teilmandant") {
    return parentType === "mandant" || parentType === "teilmandant";
  }
  return false;
}

function getAddableChildTypes(parentType: NodeType): NodeType[] {
  const types: NodeType[] = [];
  if (parentType === "holding") {
    types.push("holding");
    types.push("mandant");
  }
  if (parentType === "mandant" || parentType === "teilmandant") {
    types.push("teilmandant");
  }
  return types;
}

function NodeCard({
  node,
  isReadOnly = false,
  isActive = false,
  onClick,
  onEdit,
  onAdd,
  onArchive,
  onDelete,
}: {
  node: TreeNode;
  isReadOnly?: boolean;
  isActive?: boolean;
  onClick?: () => void;
  onEdit?: () => void;
  onAdd?: (type: NodeType) => void;
  onArchive?: () => void;
  onDelete?: () => void;
}) {
  const router = useRouter();
  const addableTypes = onAdd ? getAddableChildTypes(node.type) : [];
  const isInactive = node.status === "inactive";

  const hasKebab = !isReadOnly && !isInactive && !!(onEdit || onAdd || onArchive || onDelete);

  return (
    <div
      className={`relative inline-flex w-fit min-w-[160px] max-w-[260px] ${isInactive ? "opacity-50" : ""}`}
    >
      <button
        type="button"
        onClick={onClick}
        className={`flex-1 p-3 ${hasKebab ? "pr-12" : "pr-3"} rounded-lg border transition-all text-left shadow-sm ${
          isActive
            ? "border-l-[3px] border-l-[var(--brand-ink)] border-gray-200 dark:border-gray-700 bg-[var(--brand-mist)]"
            : isReadOnly
              ? "border-gray-200 dark:border-gray-700 bg-gray-50 dark:bg-gray-800"
              : "border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-800 hover:border-gray-400 dark:hover:border-[var(--brand-ink)] hover:shadow-md"
        } cursor-pointer focus:outline-none focus:ring-2 focus:ring-[var(--brand-ink)] focus:ring-offset-2 dark:focus:ring-offset-gray-900`}
        aria-label={`${node.type === "holding" ? "Holding" : node.type === "mandant" ? "Mandant" : "Teilmandant"} ${node.name}`}
      >
        <div className="flex flex-col gap-2">
          <div className="flex items-start justify-between gap-2">
            <div className="flex items-center gap-1.5 min-w-0 flex-1 overflow-hidden">
              {node.type === "holding" && (
                <Network
                  className="w-[18px] h-[18px] flex-shrink-0 text-gray-700"
                  strokeWidth={2}
                />
              )}
              {node.type === "mandant" && (
                <Building2
                  className="w-[18px] h-[18px] flex-shrink-0 text-gray-700"
                  strokeWidth={2}
                />
              )}
              {node.type === "teilmandant" && (
                <GitBranch
                  className="w-[18px] h-[18px] flex-shrink-0 text-gray-700"
                  strokeWidth={2}
                />
              )}
              <h3
                className="text-[13px] font-semibold text-[var(--brand-ink)] dark:text-white truncate text-left flex-1 min-w-0 pr-10"
                title={node.name}
              >
                {node.name}
              </h3>
            </div>
            <StatusBadge status={node.status} />
          </div>
        </div>
      </button>

      {hasKebab && (
        <div className="absolute top-1.5 right-1.5 z-10">
          <OrganigrammContextMenu
            onEdit={onEdit}
            onAddChild={
              onAdd && addableTypes.length > 0 ? (childType) => onAdd(childType) : undefined
            }
            addableTypes={addableTypes}
            nodeType={node.type}
            onArchive={onArchive}
            onDelete={onDelete}
          />
        </div>
      )}
    </div>
  );
}

function OrgchartConnectorRow({
  nodes,
  isReadOnly = false,
  activeNodeId,
  onNodeClick,
  onEdit,
  onAdd,
  onArchive,
  onDelete,
  parentRef,
}: {
  nodes: TreeNode[];
  isReadOnly?: boolean;
  activeNodeId?: string | null;
  onNodeClick?: (nodeId: string) => void;
  onEdit?: (node: TreeNode) => void;
  onAdd?: (node: TreeNode, childType: NodeType) => void;
  onArchive?: (node: TreeNode) => void;
  onDelete?: (node: TreeNode) => void;
  parentRef?: React.RefObject<HTMLDivElement | null>;
}) {
  const nodeRefs = useRef<Map<string, HTMLDivElement>>(new Map());
  const rowRef = useRef<HTMLDivElement>(null);
  const [, setRenderTick] = useState(0);
  const [stemHeight, setStemHeight] = useState(16);

  useEffect(() => {
    const timer = requestAnimationFrame(() => setRenderTick((t) => t + 1));
    return () => cancelAnimationFrame(timer);
  }, []);

  useEffect(() => {
    if (!rowRef.current || !parentRef?.current) return;
    const parentRect = parentRef.current.getBoundingClientRect();
    const rowRect = rowRef.current.getBoundingClientRect();
    const distance = rowRect.top - parentRect.bottom;
    if (distance > 0 && distance < 200) {
      setStemHeight(Math.max(8, distance));
    }
  }, [parentRef]);

  const [svgPaths, setSvgPaths] = useState<{ d: string; key: string }[]>([]);

  useEffect(() => {
    if (nodes.length <= 1) {
      setSvgPaths([]);
      return;
    }

    const updatePaths = () => {
      const paths: { d: string; key: string }[] = [];
      const firstNode = nodes[0];
      const lastNode = nodes[nodes.length - 1];
      if (!firstNode || !lastNode) return;
      const firstEl = nodeRefs.current.get(firstNode.id);
      const lastEl = nodeRefs.current.get(lastNode.id);
      if (!firstEl || !lastEl) return;
      const containerEl = rowRef.current;
      if (!containerEl) return;
      const containerRect = containerEl.getBoundingClientRect();
      const firstRect = firstEl.getBoundingClientRect();
      const lastRect = lastEl.getBoundingClientRect();

      const firstCenterX = firstRect.left + firstRect.width / 2 - containerRect.left;
      const lastCenterX = lastRect.left + lastRect.width / 2 - containerRect.left;
      const horizontalY = stemHeight;

      paths.push({
        key: "horizontal",
        d: `M ${firstCenterX} ${horizontalY} L ${lastCenterX} ${horizontalY}`,
      });

      for (const node of nodes) {
        const nodeEl = nodeRefs.current.get(node.id);
        if (!nodeEl) continue;
        const nodeRect = nodeEl.getBoundingClientRect();
        const nodeCenterX = nodeRect.left + nodeRect.width / 2 - containerRect.left;
        paths.push({
          key: `stem-${node.id}`,
          d: `M ${nodeCenterX} ${0} L ${nodeCenterX} ${horizontalY}`,
        });
      }

      setSvgPaths(paths);
    };

    updatePaths();
  }, [nodes, stemHeight]);

  return (
    <div ref={rowRef} className="flex items-start justify-center relative">
      <div className="relative w-full h-[32px]">
        <svg
          className="absolute inset-0 w-full h-full pointer-events-none z-0"
          aria-hidden="true"
          role="presentation"
        >
          {svgPaths.map((path) => (
            <path
              key={path.key}
              d={path.d}
              stroke="currentColor"
              className="text-gray-200 dark:text-gray-600"
              strokeWidth="1"
              fill="none"
            />
          ))}
        </svg>
      </div>
      {nodes.map((node) => {
        return (
          <div key={node.id} className="flex flex-col items-center px-3 relative">
            <div
              className="relative w-full flex justify-center"
              style={{ height: `${stemHeight}px` }}
            >
              <div
                className="absolute left-1/2 -translate-x-1/2 w-px bg-gray-200 dark:bg-gray-600"
                style={{ top: 0, height: `${stemHeight}px` }}
              />
            </div>
            <div
              ref={(el) => {
                if (el) nodeRefs.current.set(node.id, el);
              }}
            >
              <NodeCard
                node={node}
                isReadOnly={isReadOnly}
                isActive={activeNodeId === node.id}
                onClick={onNodeClick ? () => onNodeClick(node.id) : undefined}
                onEdit={onEdit ? () => onEdit(node) : undefined}
                onAdd={onAdd ? (type) => onAdd(node, type) : undefined}
                onArchive={onArchive ? () => onArchive(node) : undefined}
                onDelete={onDelete ? () => onDelete(node) : undefined}
              />
            </div>
            {node.children && node.children.length > 0 && (
              <>
                <div
                  ref={(el) => {
                    if (el) {
                      const parentEl = el.previousElementSibling?.querySelector?.("[ref]");
                    }
                  }}
                  className="w-px bg-gray-200 dark:bg-gray-600"
                  style={{ height: `${stemHeight}px` }}
                />
                <OrgchartConnectorRow
                  nodes={node.children}
                  isReadOnly={isReadOnly}
                  activeNodeId={activeNodeId}
                  onNodeClick={onNodeClick}
                  onEdit={onEdit}
                  onAdd={onAdd}
                  onArchive={onArchive}
                  onDelete={onDelete}
                  parentRef={rowRef}
                />
              </>
            )}
          </div>
        );
      })}
    </div>
  );
}

function OrgchartView({
  groupNode,
  isPDLView,
  onEdit,
  onAdd,
  onArchive,
  onDelete,
}: {
  groupNode: TreeNode;
  isPDLView: boolean;
  onEdit?: (node: TreeNode) => void;
  onAdd?: (node: TreeNode, childType: NodeType) => void;
  onArchive?: (node: TreeNode) => void;
  onDelete?: (node: TreeNode) => void;
}) {
  const [activeNodeId, setActiveNodeId] = useState<string | null>(null);
  const rootNodeRef = useRef<HTMLDivElement>(null);
  const [, setRenderTick] = useState(0);

  useEffect(() => {
    const timer = requestAnimationFrame(() => setRenderTick((t) => t + 1));
    return () => cancelAnimationFrame(timer);
  }, []);

  const handleNodeClick = (nodeId: string) => {
    setActiveNodeId((prev) => (prev === nodeId ? null : nodeId));
  };

  const [stemHeight, setStemHeight] = useState(32);

  useEffect(() => {
    if (!rootNodeRef.current) return;
    const containerEl = rootNodeRef.current;
    const childRow = containerEl.nextElementSibling;
    if (!childRow) return;
    const containerRect = containerEl.getBoundingClientRect();
    const childRect = childRow.getBoundingClientRect();
    const distance = childRect.top - containerRect.bottom;
    if (distance > 0 && distance < 200) {
      setStemHeight(Math.max(8, distance));
    }
  }, []);

  return (
    <div className="w-full">
      <div className="min-w-max p-6 flex flex-col items-center">
        <div ref={rootNodeRef}>
          <NodeCard
            node={groupNode}
            isReadOnly={isPDLView}
            isActive={activeNodeId === groupNode.id}
            onClick={() => handleNodeClick(groupNode.id)}
            onEdit={!isPDLView && onEdit ? () => onEdit(groupNode) : undefined}
            onAdd={!isPDLView && onAdd ? (type) => onAdd(groupNode, type) : undefined}
            onArchive={!isPDLView && onArchive ? () => onArchive(groupNode) : undefined}
            onDelete={!isPDLView && onDelete ? () => onDelete(groupNode) : undefined}
          />
        </div>

        {groupNode.children && groupNode.children.length > 0 && (
          <>
            <div
              className="w-px bg-gray-200 dark:bg-gray-600"
              style={{ height: `${stemHeight}px` }}
            />
            <OrgchartConnectorRow
              nodes={groupNode.children}
              isReadOnly={isPDLView}
              activeNodeId={activeNodeId}
              onNodeClick={handleNodeClick}
              onEdit={onEdit}
              onAdd={onAdd}
              onArchive={onArchive}
              onDelete={onDelete}
              parentRef={rootNodeRef}
            />
          </>
        )}
      </div>
    </div>
  );
}

interface OrgData {
  name: string;
  rechtsform: string;
  ikNummer: string;
  strasseHausnummer: string;
  plzOrt: string;
  telefon: string;
  email: string;
  contactPerson: string;
}

interface CreateEditDialogProps {
  isOpen: boolean;
  onClose: () => void;
  mode: "create" | "edit";
  nodeType: NodeType;
  nodeName?: string;
  initialData?: Partial<OrgData> | null;
  onSave: (name: string, orgData?: OrgData) => void;
}

function CreateEditDialog({
  isOpen,
  onClose,
  mode,
  nodeType,
  nodeName,
  initialData,
  onSave,
}: CreateEditDialogProps) {
  const [name, setName] = useState(initialData?.name || nodeName || "");
  const [rechtsform, setRechtsform] = useState(initialData?.rechtsform || "");
  const [ikNummer, setIkNummer] = useState(initialData?.ikNummer || "");
  const [strasseHausnummer, setStrasseHausnummer] = useState(initialData?.strasseHausnummer || "");
  const [plzOrt, setPlzOrt] = useState(initialData?.plzOrt || "");
  const [telefon, setTelefon] = useState(initialData?.telefon || "");
  const [email, setEmail] = useState(initialData?.email || "");
  const [contactPerson, setContactPerson] = useState(initialData?.contactPerson || "");
  const [ikError, setIkError] = useState<string | null>(null);
  const [fieldErrors, setFieldErrors] = useState<Record<string, string | undefined>>({});

  const validateIkNummer = (value: string): string | null => {
    if (!value) return null;
    if (!/^\d{9}$/.test(value)) {
      return "IK-Nummer muss genau 9 Ziffern enthalten";
    }
    return null;
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) {
      setFieldErrors({ name: "Dieses Feld ist erforderlich" });
      return;
    }
    const ikValidation = validateIkNummer(ikNummer);
    if (ikValidation) {
      setIkError(ikValidation);
      return;
    }
    onSave(name.trim(), {
      name: name.trim(),
      rechtsform,
      ikNummer,
      strasseHausnummer,
      plzOrt,
      telefon,
      email,
      contactPerson,
    });
    onClose();
  };

  const getTypeLabel = (type: NodeType) => {
    switch (type) {
      case "holding":
        return "Holding";
      case "mandant":
        return "Mandant";
      case "teilmandant":
        return "Teilmandant";
    }
  };

  const rechtsformOptions = [
    { value: "", label: "Bitte wählen" },
    { value: "GmbH", label: "GmbH" },
    { value: "gGmbH", label: "gGmbH" },
    { value: "GbR", label: "GbR" },
    { value: "e.V.", label: "e.V." },
    { value: "gUG", label: "gUG (haftungsbeschränkt)" },
    { value: "UG", label: "UG (haftungsbeschränkt)" },
    { value: "AG", label: "AG" },
    { value: "KG", label: "KG" },
    { value: "OHG", label: "OHG" },
    { value: "Einzelunternehmen", label: "Einzelunternehmen" },
  ];

  return (
    <Dialog.Root open={isOpen} onOpenChange={onClose}>
      <Dialog.Portal>
        <Dialog.Overlay className="fixed inset-0 bg-black/50 z-50 data-[state=open]:animate-in data-[state=closed]:animate-out data-[state=closed]:fade-out-0 data-[state=open]:fade-in-0" />
        <Dialog.Content className="fixed top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-full max-w-xl bg-white dark:bg-gray-800 rounded-lg shadow-lg p-6 z-50 data-[state=open]:animate-in data-[state=closed]:animate-out data-[state=closed]:fade-out-0 data-[state=open]:fade-in-0 data-[state=closed]:zoom-out-95 data-[state=open]:zoom-in-95 max-h-[90vh] overflow-y-auto">
          <div className="flex items-center justify-between mb-4">
            <Dialog.Title className="text-lg font-semibold text-gray-900 dark:text-white">
              {mode === "create"
                ? `${getTypeLabel(nodeType)} erstellen`
                : `${getTypeLabel(nodeType)} bearbeiten`}
            </Dialog.Title>
            <button
              type="button"
              onClick={onClose}
              aria-label="Dialog schließen"
              className="text-gray-500 hover:text-gray-700 dark:text-gray-400 dark:hover:text-gray-200 focus:outline-none focus:ring-2 focus:ring-primary-500 rounded"
            >
              <X className="w-5 h-5" aria-hidden="true" />
            </button>
          </div>
          <form onSubmit={handleSubmit} className="space-y-4">
            <Input
              id="name"
              label="Name"
              value={name}
              onChange={(e) => {
                setName(e.target.value);
                if (fieldErrors.name) setFieldErrors({ ...fieldErrors, name: undefined });
              }}
              placeholder="Name eingeben"
              error={fieldErrors.name}
            />

            <div>
              <label
                htmlFor="rechtsform"
                className="block text-body font-medium text-gray-900 dark:text-gray-50 mb-2"
              >
                Rechtsform
              </label>
              <select
                id="rechtsform"
                value={rechtsform}
                onChange={(e) => setRechtsform(e.target.value)}
                className="w-full px-3 h-9 rounded-md border bg-white dark:bg-gray-900 text-gray-900 dark:text-gray-50 focus:outline-none focus:ring-2 focus:ring-[var(--brand-ink)] focus:border-transparent transition-colors"
                style={{
                  borderColor: "var(--form-border)",
                  backgroundColor: "var(--form-bg)",
                  color: "var(--form-text)",
                }}
              >
                {rechtsformOptions.map((opt) => (
                  <option key={opt.value} value={opt.value}>
                    {opt.label}
                  </option>
                ))}
              </select>
            </div>

            <Input
              id="ik-nummer"
              label="IK-Nummer / Betriebsnummer"
              value={ikNummer}
              onChange={(e) => {
                setIkNummer(e.target.value);
                const error = validateIkNummer(e.target.value);
                setIkError(error);
              }}
              placeholder="123456789"
              maxLength={9}
              error={ikError || undefined}
            />

            <div className="space-y-1">
              <label
                htmlFor="strasse-hausnummer"
                className="block text-body font-medium text-gray-900 dark:text-gray-50 mb-2"
              >
                Straße & Hausnummer
              </label>
              <AddressAutocomplete
                inputId="strasse-hausnummer"
                value={strasseHausnummer}
                inputClass="w-full px-3 h-9 rounded-md border bg-white dark:bg-gray-900 text-gray-900 dark:text-gray-50 placeholder-gray-400 dark:placeholder-gray-500 focus:outline-none focus:ring-2 focus:ring-[var(--brand-ink)] focus:border-transparent disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
                placeholder="Musterstraße 1"
                onChange={(value) => setStrasseHausnummer(value)}
                onSelect={(address) => {
                  const fullStreet = `${address.street} ${address.houseNumber}`.trim();
                  const plzOrtValue = `${address.postalCode} ${address.city}`.trim();
                  setStrasseHausnummer(fullStreet);
                  setPlzOrt(plzOrtValue);
                }}
              />
            </div>

            <Input
              id="plz-ort"
              label="PLZ & Ort"
              value={plzOrt}
              onChange={(e) => setPlzOrt(e.target.value)}
              placeholder="12345 Musterstadt"
            />

            <Input
              id="telefon"
              label="Telefon"
              type="tel"
              value={telefon}
              onChange={(e) => setTelefon(e.target.value)}
              placeholder="+49 221 123456"
            />

            <Input
              id="email"
              label="E-Mail"
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="kontakt@pflegedienst.de"
            />

            <Input
              id="contact-person"
              label="Ansprechpartner"
              value={contactPerson}
              onChange={(e) => setContactPerson(e.target.value)}
              placeholder="Max Mustermann"
            />

            <div className="flex justify-end gap-3 pt-4">
              <button
                type="button"
                onClick={onClose}
                className="px-4 py-2 text-sm font-medium text-gray-700 dark:text-gray-300 bg-white dark:bg-gray-700 border border-gray-300 dark:border-gray-600 rounded-md hover:bg-gray-50 dark:hover:bg-gray-600"
              >
                Abbrechen
              </button>
              <button
                type="submit"
                disabled={!name.trim()}
                className="px-4 py-2 text-sm font-medium text-white bg-[var(--brand-ink)] rounded-md hover:bg-[var(--brand-slate)] disabled:opacity-50 disabled:cursor-not-allowed"
              >
                {mode === "create" ? `+ ${getTypeLabel(nodeType)}` : "Speichern"}
              </button>
            </div>
          </form>
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  );
}

export default function MandantenPage() {
  const { user, loading: authLoading } = useAuth();
  const { tenants, activeTenantId, loading: tenantLoading, refreshTenants } = useTenant();
  const { subTenants, loading: subTenantLoading, refreshSubTenants } = useSubTenant();
  const [dialogState, setDialogState] = useState<{
    isOpen: boolean;
    mode: "create" | "edit";
    nodeType: NodeType | null;
    nodeName?: string;
    parentNode: TreeNode | null;
    targetNodeId?: string;
    nodeSubTenantId?: string;
  }>({
    isOpen: false,
    mode: "create",
    nodeType: null,
    nodeName: undefined,
    parentNode: null,
    targetNodeId: undefined,
    nodeSubTenantId: undefined,
  });
  const isPDL = user?.role === ROLES.PDL;
  const isPDLView = isPDL;

  const isAdmin = user?.role === ROLES.GF;
  const [showInactive, setShowInactive] = useState(false);

  const router = useRouter();
  const [holdingApiId, setHoldingApiId] = useState<string | null>(null);
  const [holdingsData, setHoldingsData] = useState<Holding[]>([]);

  useEffect(() => {
    if (!isAdmin) return;
    getHoldings()
      .then((holdings) => {
        setHoldingsData(holdings);
        if (holdings[0]) setHoldingApiId(holdings[0].id);
      })
      .catch(() => {});
  }, [isAdmin]);

  const subTenantsData = subTenants;

  const [confirmState, setConfirmState] = useState<{
    isOpen: boolean;
    mode: "deactivate" | "delete" | null;
    node: TreeNode | null;
    isLoading: boolean;
  }>({
    isOpen: false,
    mode: null,
    node: null,
    isLoading: false,
  });
  const [deleteTargets, setDeleteTargets] = useState<DeleteTarget[]>([]);
  const [deleteTargetsLoading, setDeleteTargetsLoading] = useState(false);
  const [selectedSuccessorId, setSelectedSuccessorId] = useState<string>("");

  const loading = authLoading || tenantLoading || subTenantLoading;

  const handleEdit = useCallback(
    (node: TreeNode) => {
      const existingSubTenant = node.subTenantId
        ? subTenantsData.find((st) => st.id === node.subTenantId)
        : null;

      const existingTenant =
        !existingSubTenant && node.type === "mandant"
          ? tenants.find((t) => t.id === node.id)
          : null;

      const initialData: OrgData | null = existingSubTenant
        ? {
            name: existingSubTenant.name || "",
            rechtsform: existingSubTenant.rechtsform || "",
            ikNummer: existingSubTenant.ikNummer || "",
            strasseHausnummer: existingSubTenant.address?.strasse || "",
            plzOrt: existingSubTenant.address
              ? [existingSubTenant.address.plz, existingSubTenant.address.ort]
                  .filter(Boolean)
                  .join(" ")
              : "",
            telefon: existingSubTenant.phoneNumber || "",
            email: existingSubTenant.email || "",
            contactPerson: existingSubTenant.contactPerson || "",
          }
        : existingTenant
          ? {
              name: existingTenant.name || "",
              rechtsform: "",
              ikNummer: existingTenant.ikNummer || "",
              strasseHausnummer: "",
              plzOrt: "",
              telefon: "",
              email: "",
              contactPerson: "",
            }
          : null;

      setDialogState({
        isOpen: true,
        mode: "edit",
        nodeType: node.type,
        nodeName: node.name,
        parentNode: node,
        targetNodeId: node.id,
        nodeSubTenantId: node.subTenantId,
      });
    },
    [subTenantsData, tenants]
  );

  const handleAdd = useCallback((parentNode: TreeNode, childType: NodeType) => {
    setDialogState({
      isOpen: true,
      mode: "create",
      nodeType: childType,
      parentNode,
      targetNodeId: undefined,
    });
  }, []);

  const handleSave = useCallback(
    async (name: string, orgData?: OrgData) => {
      try {
        if (dialogState.mode === "create") {
          if (dialogState.nodeType === "teilmandant") {
            const parentId =
              dialogState.parentNode?.type === "teilmandant" && dialogState.parentNode.subTenantId
                ? dialogState.parentNode.subTenantId
                : dialogState.parentNode?.type === "mandant" && dialogState.parentNode.id
                  ? dialogState.parentNode.id
                  : activeTenantId!;
            const address = orgData
              ? {
                  strasse: orgData.strasseHausnummer || undefined,
                  plz: orgData.plzOrt ? orgData.plzOrt.split(" ")[0] : undefined,
                  ort: orgData.plzOrt ? orgData.plzOrt.split(" ").slice(1).join(" ") : undefined,
                }
              : null;
            await createSubTenant({
              name,
              tenantId: parentId,
              type: "ambulant",
              status: "active",
              rechtsform: orgData?.rechtsform || null,
              ikNummer: orgData?.ikNummer || null,
              address: address
                ? { strasse: address.strasse, plz: address.plz, ort: address.ort }
                : null,
              phoneNumber: orgData?.telefon || null,
              email: orgData?.email || null,
              contactPerson: orgData?.contactPerson || null,
            });
            await refreshSubTenants();
          } else if (dialogState.nodeType === "mandant") {
            const holdingId = dialogState.parentNode?.holdingApiId || holdingApiId;
            if (!holdingId) {
              toast.error("Keine Holding-ID verfügbar.");
              return;
            }
            await createMandant({
              name,
              holdingId,
              ikNummer: orgData?.ikNummer || undefined,
              strasse: orgData ? orgData.strasseHausnummer || undefined : undefined,
              plz: orgData ? orgData.plzOrt?.split(" ")[0] || undefined : undefined,
              ort: orgData ? orgData.plzOrt?.split(" ").slice(1).join(" ") || undefined : undefined,
            });
            await refreshTenants();
          } else if (dialogState.nodeType === "holding") {
            const holdingAddress = orgData
              ? {
                  strasse: orgData.strasseHausnummer || undefined,
                  plz: orgData.plzOrt ? orgData.plzOrt.split(" ")[0] : undefined,
                  ort: orgData.plzOrt ? orgData.plzOrt.split(" ").slice(1).join(" ") : undefined,
                }
              : undefined;
            await createHolding({
              name,
              holdingName: orgData?.name || undefined,
              holdingAddress,
            });
            await refreshTenants();
          }
        } else if (dialogState.mode === "edit") {
          if (dialogState.nodeSubTenantId && dialogState.nodeType === "teilmandant") {
            const address = orgData
              ? {
                  strasse: orgData.strasseHausnummer || undefined,
                  plz: orgData.plzOrt ? orgData.plzOrt.split(" ")[0] : undefined,
                  ort: orgData.plzOrt ? orgData.plzOrt.split(" ").slice(1).join(" ") : undefined,
                }
              : undefined;
            await updateSubTenant(dialogState.nodeSubTenantId, {
              name,
              rechtsform: orgData?.rechtsform || null,
              ikNummer: orgData?.ikNummer || null,
              address,
              phoneNumber: orgData?.telefon || null,
              email: orgData?.email || null,
              contactPerson: orgData?.contactPerson || null,
            });
            await refreshSubTenants();
          } else if (dialogState.nodeType === "holding") {
            if (dialogState.targetNodeId) {
              const holdingAddress = orgData
                ? {
                    strasse: orgData.strasseHausnummer || undefined,
                    plz: orgData.plzOrt ? orgData.plzOrt.split(" ")[0] : undefined,
                    ort: orgData.plzOrt ? orgData.plzOrt.split(" ").slice(1).join(" ") : undefined,
                  }
                : undefined;
              await updateHolding(dialogState.targetNodeId, { name, holdingAddress });
              await refreshTenants();
            }
          } else if (dialogState.nodeType === "mandant" && dialogState.targetNodeId) {
            toast.success("Mandant wurde aktualisiert.");
            await refreshTenants();
          }
        }
        setDialogState({
          isOpen: false,
          mode: "create",
          nodeType: null,
          parentNode: null,
          targetNodeId: undefined,
          nodeSubTenantId: undefined,
        });
      } catch (error) {
        console.error("Failed to save:", error);
        toast.error("Speichern fehlgeschlagen. Bitte versuchen Sie es erneut.");
      }
    },
    [
      dialogState.mode,
      dialogState.nodeType,
      dialogState.targetNodeId,
      dialogState.nodeSubTenantId,
      dialogState.parentNode,
      activeTenantId,
      holdingApiId,
      refreshSubTenants,
      refreshTenants,
    ]
  );

  const handleOpenDeactivateConfirm = useCallback((node: TreeNode) => {
    setConfirmState({
      isOpen: true,
      mode: "deactivate",
      node,
      isLoading: false,
    });
  }, []);

  const handleOpenDeleteConfirm = useCallback(
    (node: TreeNode) => {
      setConfirmState({
        isOpen: true,
        mode: "delete",
        node,
        isLoading: false,
      });
      setSelectedSuccessorId("");
      setDeleteTargets([]);
      if (node.type === "teilmandant" && activeTenantId) {
        setDeleteTargetsLoading(true);
        getDeleteTargets(activeTenantId)
          .then((targets) => setDeleteTargets(targets.filter((t) => t.id !== node.subTenantId)))
          .catch(() => setDeleteTargets([]))
          .finally(() => setDeleteTargetsLoading(false));
      }
    },
    [activeTenantId]
  );

  const handleConfirmAction = useCallback(async () => {
    const { mode, node } = confirmState;
    if (!node || !mode) return;

    setConfirmState((prev) => ({ ...prev, isLoading: true }));

    try {
      if (mode === "deactivate") {
        if (node.type === "mandant" && activeTenantId) {
          await deactivateTenant(activeTenantId);
          await refreshTenants();
          toast.success(`Mandant "${node.name}" wurde deaktiviert.`);
        }
      } else if (mode === "delete") {
        if (node.type === "teilmandant" && node.subTenantId && activeTenantId) {
          if (!selectedSuccessorId) {
            toast.error("Bitte wählen Sie einen Nachfolger-Teilmandanten aus.");
            setConfirmState((prev) => ({ ...prev, isLoading: false }));
            return;
          }
          await deleteSubTenantWithSuccessor(activeTenantId, node.subTenantId, selectedSuccessorId);
          await refreshSubTenants();
          toast.success(`Teilmandant "${node.name}" wurde gelöscht.`);
        }
      }
    } catch (error) {
      console.error(`Failed to ${mode}:`, error);
      toast.error(`${mode === "deactivate" ? "Deaktivieren" : "Löschen"} fehlgeschlagen.`);
    } finally {
      setConfirmState({
        isOpen: false,
        mode: null,
        node: null,
        isLoading: false,
      });
      setDeleteTargets([]);
      setSelectedSuccessorId("");
    }
  }, [confirmState, refreshSubTenants, refreshTenants, selectedSuccessorId, activeTenantId]);

  const handleCancelConfirm = useCallback(() => {
    setConfirmState({
      isOpen: false,
      mode: null,
      node: null,
      isLoading: false,
    });
  }, []);

  if (loading) {
    return (
      <div className="min-h-screen bg-gray-50 dark:bg-gray-900 flex items-center justify-center">
        <div className="text-center">
          <div className="w-8 h-8 border-4 border-[var(--brand-ink)] border-t-transparent rounded-full animate-spin mx-auto mb-4" />
          <p className="text-gray-600 dark:text-gray-400">Lade Mandantendaten...</p>
        </div>
      </div>
    );
  }

  if (!isAdmin && !isPDL) {
    return (
      <div className="min-h-screen bg-gray-50 dark:bg-gray-900 flex items-center justify-center p-4">
        <div className="text-center">
          <h1 className="text-2xl font-bold text-gray-900 dark:text-white mb-2">Kein Zugriff</h1>
          <p className="text-gray-600 dark:text-gray-400">
            Diese Seite ist nur für GF/PDL verfügbar.
          </p>
        </div>
      </div>
    );
  }

  const buildTreeNode = (
    name: string,
    type: NodeType,
    children?: TreeNode[],
    status?: "active" | "inactive" | "draft",
    subTenantId?: string
  ): TreeNode => ({
    id: `${type}-${name}-${subTenantId || ""}`,
    name,
    type,
    status,
    subTenantId,
    children,
  });

  let holdingNode: TreeNode;

  if (isAdmin) {
    const mandantenNodes = tenants.map((tenant) => {
      const tenantSubTenants =
        tenants.length === 1 || tenant.id === activeTenantId ? subTenantsData : [];
      const filteredSubTenants = showInactive
        ? tenantSubTenants
        : tenantSubTenants.filter((st) => st.status !== "inactive");
      return buildTreeNode(
        tenant.name,
        "mandant",
        filteredSubTenants.map((st) =>
          buildTreeNode(st.name, "teilmandant", undefined, st.status, st.id)
        ),
        "active"
      );
    });

    const holdingTreeNode = buildTreeNode("Orai Holding", "holding", mandantenNodes, "active");
    holdingNode = holdingApiId ? { ...holdingTreeNode, holdingApiId } : holdingTreeNode;
  } else if (isPDL && activeTenantId) {
    const activeTenant = tenants.find((t) => t.id === activeTenantId);
    const allSubTenants = subTenantsData.map((st) =>
      buildTreeNode(st.name, "teilmandant", undefined, st.status, st.id)
    );
    const filteredSubTenants = showInactive
      ? allSubTenants
      : allSubTenants.filter((st) => st.status !== "inactive");

    holdingNode = buildTreeNode(
      activeTenant?.name || "Mandant",
      "mandant",
      filteredSubTenants,
      "active"
    );
  } else {
    holdingNode = buildTreeNode("Keine Mandanten im System verfügbar", "holding", [], "inactive");
  }

  return (
    <div className="min-h-screen bg-gray-50 dark:bg-gray-900 relative flex flex-col">
      <div className="max-w-full mx-auto px-4 sm:px-6 flex flex-col flex-1 w-full pt-6">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 mb-6">
          <div>
            <h1 className="text-2xl font-bold text-gray-900 dark:text-white">Mandanten</h1>
            <p className="text-sm text-gray-600 dark:text-gray-400 mt-1">
              {isAdmin
                ? "Organigramm: Holding → Mandanten → Teilmandanten"
                : "Übersicht Ihrer Teilmandanten"}
            </p>
          </div>
          <ToggleSwitch
            id="show-inactive-toggle"
            checked={showInactive}
            onCheckedChange={setShowInactive}
            label={showInactive ? "Archivierte ausblenden" : "Archivierte einblenden"}
          />
        </div>

        <div className="flex-1 bg-white dark:bg-gray-800 rounded-xl shadow-sm border border-gray-200 dark:border-gray-700 overflow-visible">
          <OrgchartView
            groupNode={holdingNode}
            isPDLView={isPDLView}
            onEdit={!isPDLView ? handleEdit : undefined}
            onAdd={!isPDLView ? handleAdd : undefined}
            onArchive={!isPDLView ? handleOpenDeactivateConfirm : undefined}
            onDelete={!isPDLView ? handleOpenDeleteConfirm : undefined}
          />
        </div>
      </div>

      {dialogState.isOpen && dialogState.nodeType && (
        <CreateEditDialog
          isOpen={dialogState.isOpen}
          onClose={() =>
            setDialogState({
              isOpen: false,
              mode: "create",
              nodeType: null,
              parentNode: null,
            })
          }
          mode={dialogState.mode}
          nodeType={dialogState.nodeType}
          nodeName={dialogState.nodeName}
          initialData={
            dialogState.mode === "edit"
              ? (() => {
                  if (dialogState.nodeSubTenantId) {
                    const st = subTenantsData.find((s) => s.id === dialogState.nodeSubTenantId);
                    if (!st) return null;
                    return {
                      name: st.name || "",
                      rechtsform: st.rechtsform || "",
                      ikNummer: st.ikNummer || "",
                      strasseHausnummer: st.address?.strasse || "",
                      plzOrt: st.address
                        ? [st.address.plz, st.address.ort].filter(Boolean).join(" ")
                        : "",
                      telefon: st.phoneNumber || "",
                      email: st.email || "",
                      contactPerson: st.contactPerson || "",
                    };
                  }
                  if (dialogState.nodeType === "mandant" && dialogState.targetNodeId) {
                    const t = tenants.find((m) => m.id === dialogState.targetNodeId);
                    if (!t) return null;
                    return {
                      name: t.name || "",
                      rechtsform: "",
                      ikNummer: t.ikNummer || "",
                      strasseHausnummer: "",
                      plzOrt: "",
                      telefon: "",
                      email: "",
                      contactPerson: "",
                    };
                  }
                  if (dialogState.nodeType === "holding" && dialogState.targetNodeId) {
                    const h = holdingsData.find((x) => x.id === dialogState.targetNodeId);
                    if (!h) return null;
                    const addr = h.holdingAddress as Record<string, string> | null;
                    return {
                      name: h.name || "",
                      rechtsform: "",
                      ikNummer: "",
                      strasseHausnummer: addr?.strasse || "",
                      plzOrt: addr ? [addr.plz, addr.ort].filter(Boolean).join(" ") : "",
                      telefon: "",
                      email: "",
                      contactPerson: "",
                    };
                  }
                  return null;
                })()
              : null
          }
          onSave={handleSave}
        />
      )}

      {confirmState.mode === "deactivate" && (
        <ConfirmModal
          isOpen={confirmState.isOpen}
          title="Mandant deaktivieren"
          message={`Mandanten "${confirmState.node?.name}" wirklich deaktivieren? Bestehende Daten bleiben erhalten.`}
          confirmText="Deaktivieren"
          variant="danger"
          isLoading={confirmState.isLoading}
          onConfirm={handleConfirmAction}
          onCancel={handleCancelConfirm}
        />
      )}

      {confirmState.mode === "delete" && confirmState.node?.type === "teilmandant" && (
        <Modal
          isOpen={confirmState.isOpen}
          onClose={handleCancelConfirm}
          title="Teilmandant löschen"
          size="md"
          footer={
            <div className="flex justify-end gap-3">
              <Button
                variant="secondary"
                onClick={handleCancelConfirm}
                disabled={confirmState.isLoading}
              >
                Abbrechen
              </Button>
              <Button
                variant="danger"
                onClick={handleConfirmAction}
                isLoading={confirmState.isLoading}
                disabled={!selectedSuccessorId || deleteTargetsLoading}
              >
                Löschen
              </Button>
            </div>
          }
        >
          <p className="text-sm text-gray-700 dark:text-gray-300 mb-4">
            Welchem Mandanten/Teilmandanten sollen die Datensätze von "{confirmState.node?.name}"
            zugeordnet werden?
          </p>
          {deleteTargetsLoading ? (
            <div className="flex items-center justify-center py-4">
              <div className="w-5 h-5 border-2 border-[var(--brand-ink)] border-t-transparent rounded-full animate-spin" />
              <span className="ml-2 text-sm text-gray-500">Lade verfügbare Ziele...</span>
            </div>
          ) : deleteTargets.length === 0 ? (
            <div className="py-3 px-4 bg-amber-50 dark:bg-amber-900/20 border border-amber-200 dark:border-amber-800 rounded-lg">
              <p className="text-sm text-amber-800 dark:text-amber-200">
                Keine weiteren Teilmandanten als Nachfolger verfügbar. Erstellen Sie zuerst einen
                weiteren Teilmandanten, bevor Sie diesen löschen.
              </p>
            </div>
          ) : (
            <div>
              <label
                htmlFor="successor"
                className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1"
              >
                Nachfolger für Datenmigration
              </label>
              <select
                id="successor"
                value={selectedSuccessorId}
                onChange={(e) => setSelectedSuccessorId(e.target.value)}
                className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-md shadow-sm focus:ring-[var(--brand-ink)] focus:border-[var(--brand-ink)] dark:bg-gray-700 dark:text-white"
              >
                <option value="">-- Bitte wählen --</option>
                {deleteTargets.map((target) => (
                  <option key={target.id} value={target.id}>
                    {target.name}
                  </option>
                ))}
              </select>
              <p className="text-xs text-gray-500 dark:text-gray-400 mt-1">
                Alle Klienten, Mitarbeiter, Touren und Einstellungen werden zum ausgewählten
                Nachfolger übertragen.
              </p>
            </div>
          )}
        </Modal>
      )}
    </div>
  );
}
