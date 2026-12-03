import { useEffect, useMemo, useRef, useState } from 'react'
import { useAppStore } from './hooks/useAppStore'
import { useAuth } from './hooks/useAuth'
import { useCloudSync } from './hooks/useCloudSync'
import { useHouseholds } from './hooks/useHouseholds'
import { useInviteBootstrap } from './hooks/useInviteBootstrap'
import { SpaceFormModal, type SpaceFormDefaults } from './components/SpaceFormModal'
import { SpaceFolderView } from './components/SpaceFolderView'
import { GroupedSpaceList } from './components/GroupedSpaceList'
import { SpaceView } from './components/SpaceView'
import { SavingsSection } from './components/SavingsSection'
import { WishlistSection } from './components/WishlistSection'
import { InstallButton } from './components/InstallButton'
import { LockScreen } from './components/LockScreen'
import { LoginScreen } from './components/LoginScreen'
import { PrivacyModal } from './components/PrivacyModal'
import { IdentitySetupModal } from './components/IdentitySetupModal'
import { ProfileOnboardingModal } from './components/ProfileOnboardingModal'
import { DefaultCurrencyModal } from './components/DefaultCurrencyModal'
import { HouseholdModal } from './components/HouseholdModal'
import { HouseholdDashboard } from './components/HouseholdDashboard'
import { PlanScreen } from './components/PlanScreen'
import { UpgradeModal, type UpgradeFeature } from './components/UpgradeModal'
import { OnboardingTour } from './components/OnboardingTour'
import { OfflineBanner } from './components/OfflineBanner'
import { SetupRequiredScreen } from './components/SetupRequiredScreen'
import { AccessDeniedScreen } from './components/AccessDeniedScreen'
import { BrandLogo } from './components/BrandLogo'
import { MEMBER_COLORS } from './types'
import type { ExpenseDraft } from './types'
import { BRAND } from './lib/brand'
import { hasPinProtection, isUnlocked } from './lib/access'
import { canAccessSpace, identityKeyFrom } from './lib/identity'
import { starterData } from './lib/storage'
import { canAddSpace, limitsFor, tierIncludesFeature } from './lib/plans'
import {
  aggregateHouseholdMembers,
  expenseSpaces,
  findModuleHubSpace,
  isModuleHubSpace,
} from './lib/householdHub'
import { childKindForFolder, childSpacesOf, isFolderSpace } from './lib/spacePresets'
import { isPlatformAdmin } from './lib/admin'
import { AppIcon, UiLock } from './components/AppIcon'
import { captureJoinFromWindow } from './lib/joinInvite'
import { isJoiningHousehold, resolveInvitedHousehold } from './lib/inviteContext'
import { usePlanPreview, resolveEffectivePlanTier } from './hooks/usePlanPreview'
import {
  isCurrencyConfigured,
  resolveDefaultCurrency,
  setDefaultCurrency,
} from './lib/userPreferences'

captureJoinFromWindow(
  window.location.search,
  sessionStorage,
  localStorage,
  (path) => window.history.replaceState({}, '', path),
  window.location.pathname,
)

/** Contenedor raíz migrado a Tailwind (shell móvil premium, fase 1). */
const PAGE_CANVAS_CLASS =
  'min-h-dvh min-h-[100dvh] bg-paper font-body text-ink antialiased [text-size-adjust:100%] bg-[radial-gradient(1100px_640px_at_0%_-8%,rgba(0,128,128,0.18),transparent_55%),radial-gradient(900px_560px_at_100%_0%,rgba(255,127,80,0.16),transparent_48%),radial-gradient(700px_480px_at_70%_100%,rgba(255,165,0,0.1),transparent_50%),linear-gradient(165deg,#eef6f6_0%,#f7f9f8_45%,#f3f1ec_100%)]'

const APP_SHELL_CLASS =
  'relative mx-auto flex w-full min-h-0 max-w-[70rem] flex-col overflow-x-clip px-4 pt-5 pb-[calc(3.5rem+env(safe-area-inset-bottom,0px))] pl-[max(1rem,env(safe-area-inset-left,0px))] pr-[max(1rem,env(safe-area-inset-right,0px))]'

const APP_LOADING_TEXT_CLASS =
  'py-16 text-center text-sm font-medium tracking-tight text-muted'

export default function App() {
  const auth = useAuth()
  const store = useAppStore()
  const tenant = useHouseholds(auth.user)
  const invite = useInviteBootstrap(auth.user)

  useEffect(() => {
    captureJoinFromWindow(
      window.location.search,
      sessionStorage,
      localStorage,
      (path) => window.history.replaceState({}, '', path),
      window.location.pathname,
    )
  }, [])
  const [showSpaceForm, setShowSpaceForm] = useState(false)
  const [spaceFormDefaults, setSpaceFormDefaults] = useState<
    SpaceFormDefaults | undefined
  >(undefined)
  const [sidebarOpen, setSidebarOpen] = useState(() =>
    window.matchMedia('(min-width: 861px)').matches,
  )
  const [showPrivacy, setShowPrivacy] = useState(false)
  const [showIdentitySetup, setShowIdentitySetup] = useState(false)
  const [showHousehold, setShowHousehold] = useState(false)
  const [showPlans, setShowPlans] = useState(false)
  const [showDefaultCurrency, setShowDefaultCurrency] = useState(false)
  const [localSessionOpen, setLocalSessionOpen] = useState(true)
  const [spaceQuery, setSpaceQuery] = useState('')
  const [unlocked, setUnlocked] = useState(() => isUnlocked())
  const [expenseNudge, setExpenseNudge] = useState(0)
  const [mainView, setMainView] = useState<
    'dashboard' | 'espacios' | 'ahorros' | 'cotizaciones' | 'ajustes'
  >('espacios')
  const [upgradeFeature, setUpgradeFeature] = useState<UpgradeFeature | null>(null)
  const [pendingExpenseDraft, setPendingExpenseDraft] = useState<{
    spaceId: string
    draft: ExpenseDraft
  } | null>(null)

  const { previewTier, setPreviewTier } = usePlanPreview()
  const localDevelopment = !auth.cloudEnabled && import.meta.env.DEV
  const householdTier = tenant.activeHousehold?.planTier ?? null
  const planTier = resolveEffectivePlanTier({
    previewTier,
    householdTier,
    localDevelopment,
    cloudEnabled: auth.cloudEnabled,
  })

  useEffect(() => {
    if (auth.cloudEnabled && previewTier) setPreviewTier(null)
  }, [auth.cloudEnabled, previewTier, setPreviewTier])

  const myKey = useMemo(
    () =>
      identityKeyFrom(
        auth.cloudEnabled ? auth.user?.email : null,
        store.localIdentity,
      ),
    [auth.cloudEnabled, auth.user?.email, store.localIdentity],
  )
  const myUid = auth.user?.uid ?? null

  const visibleSpaces = useMemo(
    () =>
      store.spaces.filter((space) => {
        if (isModuleHubSpace(space)) return false
        if (space.visibility !== 'personal') return true
        if (space.ownerUid) return space.ownerUid === myUid
        return canAccessSpace(space, myKey)
      }),
    [store.spaces, myKey, myUid],
  )
  const expenseSpacesList = useMemo(() => expenseSpaces(store.spaces), [store.spaces])
  const moduleHub = useMemo(() => findModuleHubSpace(store.spaces), [store.spaces])
  const householdMembers = useMemo(
    () => aggregateHouseholdMembers(store.spaces),
    [store.spaces],
  )

  useEffect(() => {
    if (!store.ready) return
    if (!moduleHub) store.ensureModuleHub()
  }, [store.ready, moduleHub, store])

  useEffect(() => {
    const active = store.spaces.find((space) => space.id === store.activeSpaceId)
    if (active && isModuleHubSpace(active)) {
      const first = visibleSpaces[0]
      if (first) store.setActiveSpaceId(first.id)
    }
  }, [store.activeSpaceId, store.spaces, visibleSpaces, store])
  const openSpaceForm = (defaults?: SpaceFormDefaults) => {
    setSpaceFormDefaults(defaults)
    setShowSpaceForm(true)
  }

  const creatorMember = useMemo(() => {
    const name =
      tenant.profile?.displayName?.trim() ||
      tenant.profile?.firstName?.trim() ||
      store.localIdentity?.name?.trim() ||
      ''
    if (!name) return undefined
    return { name, uid: myUid }
  }, [
    tenant.profile?.displayName,
    tenant.profile?.firstName,
    store.localIdentity?.name,
    myUid,
  ])

  useEffect(() => {
    if (!store.ready) return
    if (auth.cloudEnabled) return
    if (!myKey && !showIdentitySetup) {
      setShowIdentitySetup(true)
    }
  }, [store.ready, auth.cloudEnabled, myKey, showIdentitySetup])

  useEffect(() => {
    if (!store.ready) return
    if (isCurrencyConfigured()) return
    if (auth.cloudEnabled && !tenant.profile) return
    if (!auth.cloudEnabled && !myKey) return
    if (showIdentitySetup) return
    setShowDefaultCurrency(true)
  }, [
    store.ready,
    auth.cloudEnabled,
    tenant.profile,
    myKey,
    showIdentitySetup,
  ])

  useEffect(() => {
    if (!store.activeSpaceId) return
    if (visibleSpaces.some((s) => s.id === store.activeSpaceId)) return
    store.setActiveSpaceId(visibleSpaces[0]?.id ?? null)
  }, [visibleSpaces, store.activeSpaceId, store.setActiveSpaceId])

  const getSnapshotRef = useRef(store.getSnapshot)
  getSnapshotRef.current = store.getSnapshot

  const storeApi = useMemo(
    () => ({
      ready: store.ready,
      replaceAllData: store.replaceAllData,
      getSnapshot: () => getSnapshotRef.current(),
    }),
    [store.ready, store.replaceAllData],
  )

  const syncRev = `${store.activeSpaceId}:${store.spaces
    .map(
      (s) =>
        `${s.id}:${s.updatedAt}:${s.expenses.length}:${s.members.length}`,
    )
    .join('|')}`

  useCloudSync(
    auth.status === 'signed_in',
    auth.user?.uid ?? null,
    tenant.activeHouseholdId,
    storeApi,
    syncRev,
  )

  if (!auth.cloudEnabled && !localDevelopment) {
    return <SetupRequiredScreen />
  }

  if (localDevelopment && !localSessionOpen) {
    return (
      <LoginScreen
        preview
        onPreviewEnter={() => setLocalSessionOpen(true)}
      />
    )
  }

  if (auth.cloudEnabled && auth.status === 'loading') {
    return (
      <div className={PAGE_CANVAS_CLASS}>
        <div className={APP_SHELL_CLASS}>
          <p className={APP_LOADING_TEXT_CLASS}>Cargando tu cuenta…</p>
        </div>
      </div>
    )
  }
  if (auth.cloudEnabled && auth.status === 'signed_out' && auth.error === 'ACCESS_DENIED') {
    return <AccessDeniedScreen />
  }

  if (auth.cloudEnabled && auth.status !== 'signed_in') {
    return <LoginScreen />
  }

  if (auth.cloudEnabled && tenant.loading) {
    return (
      <div className={PAGE_CANVAS_CLASS}>
        <div className={APP_SHELL_CLASS}>
          <p className={APP_LOADING_TEXT_CLASS}>Preparando tu hogar…</p>
        </div>
      </div>
    )
  }

  if (auth.cloudEnabled && auth.user?.email && !tenant.profile) {
    const invitedHousehold =
      invite.inviteHousehold ??
      resolveInvitedHousehold(tenant.households, auth.user.email)
    const joining = Boolean(
      invitedHousehold ||
        isJoiningHousehold(tenant.households, auth.user.email) ||
        invite.joinId,
    )
    return (
      <ProfileOnboardingModal
        email={auth.user.email}
        googleName={auth.user.displayName}
        joiningHouseholdName={invitedHousehold?.name ?? null}
        loadError={invite.inviteError ?? tenant.error}
        inviteLoading={invite.inviteLoading}
        onHomeClick={() => {
          window.location.href = '/'
        }}
        onComplete={async (input) => {
          if (invite.inviteError) {
            throw new Error(invite.inviteError)
          }
          setDefaultCurrency(input.defaultCurrency)
          if (!joining) {
            const initial = starterData(input.defaultCurrency)
            initial.spaces[0].members.push({
              id: auth.user!.uid,
              userUid: auth.user!.uid,
              name: `${input.firstName} ${input.lastName}`.trim(),
              income: 0,
              color: MEMBER_COLORS[0],
              createdAt: new Date().toISOString(),
            })
            store.replaceAllData(initial)
          }
          await tenant.completeProfile(input)
        }}
      />
    )
  }

  // PIN local opcional (extra en el dispositivo)
  if (hasPinProtection() && !unlocked) {
    return <LockScreen onUnlocked={() => setUnlocked(true)} />
  }

  if (!store.ready) {
    return (
      <div className={PAGE_CANVAS_CLASS}>
        <div className={APP_SHELL_CLASS}>
          <p className={APP_LOADING_TEXT_CLASS}>Cargando {BRAND.name}…</p>
        </div>
      </div>
    )
  }

  const activeSpace =
    visibleSpaces.find((s) => s.id === store.activeSpaceId) ?? null
  const canOpenHousehold = Boolean(auth.cloudEnabled && tenant.activeHousehold)
  const householdLimits = tenant.activeHousehold
    ? limitsFor(planTier)
    : null
  const openHousehold = () => {
    void tenant.refresh()
    setShowHousehold(true)
    setSidebarOpen(false)
  }
  const openPlans = () => {
    setShowPlans(true)
    setSidebarOpen(false)
  }
  const openUpgrade = (feature: UpgradeFeature) => {
    setUpgradeFeature(feature)
    setSidebarOpen(false)
  }
  const navigateModule = (
    view: 'dashboard' | 'espacios' | 'ahorros' | 'cotizaciones' | 'ajustes',
    feature?: UpgradeFeature,
  ) => {
    if (feature === 'budgets' && !tierIncludesFeature(planTier, 'budgets')) {
      openUpgrade('budgets')
      return
    }
    if (view === 'ahorros' && !tierIncludesFeature(planTier, 'savings')) {
      openUpgrade('savings')
      return
    }
    if (view === 'cotizaciones' && !tierIncludesFeature(planTier, 'wishlist')) {
      openUpgrade('wishlist')
      return
    }
    if (view === 'ajustes') {
      setShowPrivacy(true)
      setSidebarOpen(false)
      return
    }
    setMainView(view)
    setSidebarOpen(view === 'espacios' && window.matchMedia('(min-width: 861px)').matches)
  }
  const registerWishlistExpense = (spaceId: string, draft: ExpenseDraft) => {
    store.setActiveSpaceId(spaceId)
    setMainView('espacios')
    setSidebarOpen(false)
    setPendingExpenseDraft({ spaceId, draft })
  }

  const planLimits = limitsFor(planTier)

  const navItems = [
    { id: 'dashboard' as const, label: 'Dashboard global', locked: false },
    { id: 'espacios' as const, label: 'Mis espacios', locked: false },
    { id: 'ahorros' as const, label: 'Metas de ahorro', locked: !planLimits.features.savings },
    {
      id: 'cotizaciones' as const,
      label: 'Planificador de compras',
      locked: !planLimits.features.wishlist,
    },
    { id: 'ajustes' as const, label: 'Ajustes', locked: false },
  ]

  const goHome = () => {
    setMainView('dashboard')
    setSidebarOpen(window.matchMedia('(min-width: 861px)').matches)
    window.scrollTo({ top: 0, behavior: 'smooth' })
  }

  return (
    <div className={PAGE_CANVAS_CLASS}>
      <div className={APP_SHELL_CLASS}>
      <OfflineBanner />
      {previewTier ? (
        <div className="plan-preview-banner plan-preview-banner-top">
          <span>
            Plan de prueba: <strong>{limitsFor(planTier).label}</strong>
          </span>
          <button type="button" className="btn btn-ghost btn-sm" onClick={openPlans}>
            Cambiar
          </button>
          <button
            type="button"
            className="btn btn-ghost btn-sm"
            onClick={() => setPreviewTier(null)}
          >
            Quitar
          </button>
        </div>
      ) : null}
      <OnboardingTour ready={store.ready} />
      <header className="topbar">
        <div className="brand-block">
          <button
            type="button"
            className="btn btn-ghost btn-sm menu-toggle hide-sm"
            aria-label={sidebarOpen ? 'Cerrar menú' : 'Abrir menú'}
            aria-expanded={sidebarOpen}
            onClick={() => setSidebarOpen((v) => !v)}
          >
            <AppIcon name="menu" size={20} className="ui-icon" />
          </button>
          <BrandLogo size="md" showWordmark onHomeClick={goHome} />
          <div className="brand-sub-wrap">
            {canOpenHousehold ? (
              <>
                <button
                  type="button"
                  className="brand-sub brand-sub-link hide-sm"
                  onClick={openHousehold}
                >
                  {tenant.activeHousehold?.name ?? 'Mi hogar'}
                  {householdLimits ? ` · Plan ${householdLimits.label}` : ''}
                  {tenant.profile?.firstName
                    ? ` · ${tenant.profile.firstName}`
                    : ''}
                </button>
                <button
                  type="button"
                  className="brand-sub brand-sub-link show-sm"
                  onClick={openHousehold}
                >
                  {tenant.activeHousehold?.name ?? 'Mi hogar'}
                </button>
              </>
            ) : (
              <div className="brand-sub">
                {store.localIdentity?.name
                  ? `Local · ${store.localIdentity.name}`
                  : BRAND.tagline}
              </div>
            )}
          </div>
        </div>
        <div className="topbar-actions">
          <button type="button" className="btn btn-ghost btn-sm hide-sm" onClick={openPlans}>
            Plan {limitsFor(planTier).label}
          </button>
          {localDevelopment ? (
            <button
              type="button"
              className="btn btn-ghost btn-sm hide-sm"
              onClick={() => {
                if (
                  confirm(
                    '¿Restablecer datos de ejemplo? Se perderán los cambios locales.',
                  )
                ) {
                  store.resetDemo()
                }
              }}
            >
              Datos de ejemplo
            </button>
          ) : null}
          {canOpenHousehold ? (
            <button
              type="button"
              className="btn btn-secondary family-entry hide-sm"
              onClick={openHousehold}
            >
              Familia
            </button>
          ) : null}
          <button
            type="button"
            className="btn btn-primary"
            onClick={() => {
              if (
                tenant.activeHousehold &&
                !canAddSpace(tenant.activeHousehold, expenseSpacesList)
              ) {
                alert(
                  `El plan ${limitsFor(tenant.activeHousehold.planTier).label} admite hasta ${limitsFor(tenant.activeHousehold.planTier).maxSpaces} espacios.`,
                )
                return
              }
              openSpaceForm()
            }}
          >
            + Nuevo espacio
          </button>
        </div>
      </header>

      <div
        className={`layout${sidebarOpen ? ' sidebar-open' : ' sidebar-closed'}`}
      >
        {sidebarOpen ? (
          <button
            type="button"
            className="sidebar-backdrop"
            aria-label="Cerrar menú"
            onClick={() => setSidebarOpen(false)}
          />
        ) : null}
        <aside className="panel panel-pad side-panel">
          <nav className="sidebar-primary-nav" aria-label="Módulos principales">
            {navItems.map((item) => (
              <button
                key={item.id}
                type="button"
                className={`sidebar-nav-link${mainView === item.id ? ' active' : ''}${item.locked ? ' nav-locked' : ''}`}
                onClick={() => navigateModule(item.id)}
              >
                {item.locked ? <UiLock size={14} className="ui-icon ui-icon-lock ui-icon-inline" /> : null}
                {item.label}
              </button>
            ))}
          </nav>

          {mainView === 'espacios' ? (
            <>
          {tenant.households.length > 1 ? (
            <label className="field household-switcher">
              Hogar
              <select
                value={tenant.activeHouseholdId ?? ''}
                onChange={(event) =>
                  tenant.setActiveHouseholdId(event.target.value)
                }
              >
                {tenant.households.map((household) => (
                  <option key={household.id} value={household.id}>
                    {household.name}
                  </option>
                ))}
              </select>
            </label>
          ) : null}
          <div className="side-head">
            <div className="side-title">Espacios</div>
            <button
              type="button"
              className="btn btn-ghost btn-sm sidebar-close show-sm"
              onClick={() => setSidebarOpen(false)}
            >
              Cerrar
            </button>
          </div>
          <label className="sidebar-search">
            <span className="sr-only">Buscar espacio</span>
            <input
              type="search"
              value={spaceQuery}
              onChange={(event) => setSpaceQuery(event.target.value)}
              placeholder="Buscar espacio…"
            />
          </label>
          <div className="space-list">
            {visibleSpaces.length === 0 ? (
              <p className="sidebar-empty">
                Todavía no hay espacios. Crea uno con Nuevo, abajo.
              </p>
            ) : (
              <GroupedSpaceList
                spaces={visibleSpaces}
                activeSpaceId={store.activeSpaceId}
                query={spaceQuery}
                onSelect={(spaceId) => {
                  store.setActiveSpaceId(spaceId)
                  setSidebarOpen(false)
                }}
                onCreateInFolder={(folderId, childKind) => {
                  setSidebarOpen(false)
                  openSpaceForm({ kind: childKind, parentSpaceId: folderId })
                }}
              />
            )}
          </div>
            </>
          ) : null}
          <div className="sidebar-tools">
            <button
              type="button"
              className="btn btn-primary btn-sm"
              onClick={() => {
                setSidebarOpen(false)
                openSpaceForm()
              }}
            >
              + Nuevo espacio
            </button>
            {canOpenHousehold ? (
              <button
                type="button"
                className="btn btn-family btn-sm dock-duplicate"
                onClick={openHousehold}
              >
                Mi hogar y familia
              </button>
            ) : null}
            <button
              type="button"
              className="btn btn-ghost btn-sm hide-sm"
              onClick={openPlans}
            >
              Plan {planLimits.label}
            </button>
            <InstallButton />
          </div>
        </aside>

        {mainView === 'dashboard' && tenant.activeHousehold ? (
          <HouseholdDashboard
            household={tenant.activeHousehold}
            spaces={expenseSpacesList}
            hubSpace={moduleHub}
            memberCount={householdMembers.length}
            planTier={planTier}
            onOpenHousehold={openHousehold}
            onOpenPlans={openPlans}
            onOpenSpace={(spaceId) => {
              store.setActiveSpaceId(spaceId)
              navigateModule('espacios')
            }}
            onOpenSavings={() => navigateModule('ahorros')}
            onOpenWishlist={() => navigateModule('cotizaciones')}
          />
        ) : mainView === 'dashboard' ? (
          <section className="panel welcome">
            <h1>Dashboard global</h1>
            <p>Resumen del hogar, saldos y accesos rápidos.</p>
            {visibleSpaces.length === 0 ? (
              <button type="button" className="btn btn-primary" onClick={() => openSpaceForm()}>
                Crear primer espacio
              </button>
            ) : (
              <button type="button" className="btn btn-primary" onClick={() => navigateModule('espacios')}>
                Ir a mis espacios
              </button>
            )}
          </section>
        ) : mainView === 'espacios' && activeSpace && isFolderSpace(activeSpace) ? (
          <SpaceFolderView
            folder={activeSpace}
            children={childSpacesOf(visibleSpaces, activeSpace.id)}
            onOpenChild={(spaceId) => store.setActiveSpaceId(spaceId)}
            onCreateChild={() => {
              const childKind = childKindForFolder(activeSpace.kind) ?? 'viaje'
              openSpaceForm({ kind: childKind, parentSpaceId: activeSpace.id })
            }}
            onDeleteFolder={() => store.deleteSpace(activeSpace.id)}
          />
        ) : mainView === 'espacios' && activeSpace ? (
          <SpaceView
            space={activeSpace}
            expenseNudge={expenseNudge}
            onDeleteSpace={() => store.deleteSpace(activeSpace.id)}
            onAddMember={(input) => store.addMember(activeSpace.id, input)}
            onUpdateMember={(id, input) =>
              store.updateMember(activeSpace.id, id, input)
            }
            onRemoveMember={(id) => store.removeMember(activeSpace.id, id)}
            onAddExpense={(input) => store.addExpense(activeSpace.id, input)}
            onUpdateExpense={(id, input) =>
              store.updateExpense(activeSpace.id, id, input)
            }
            onRemoveExpense={(id) => store.removeExpense(activeSpace.id, id)}
            onAddTemplate={(input) => store.addTemplate(activeSpace.id, input)}
            onRemoveTemplate={(id) =>
              store.removeTemplate(activeSpace.id, id)
            }
            onAddInstallmentPlan={(input) =>
              store.addInstallmentPlan(activeSpace.id, input)
            }
            onRecordSettlement={(input) =>
              store.recordSettlement(activeSpace.id, input)
            }
            onRemoveSettlement={(id) =>
              store.removeSettlementRecord(activeSpace.id, id)
            }
            onSetCategoryBudget={(monthKey, category, limit) =>
              store.setCategoryBudget(activeSpace.id, monthKey, category, limit)
            }
            currentUserUid={myUid}
            viewerName={tenant.profile?.displayName ?? store.localIdentity?.name ?? null}
            otherSpaces={visibleSpaces
              .filter((item) => item.id !== activeSpace.id)
              .map((item) => ({ id: item.id, name: item.name }))}
            onMoveExpense={(expenseId, toSpaceId) =>
              store.moveExpense(activeSpace.id, expenseId, toSpaceId)
            }
            planTier={planTier}
            onUpdateSpace={(patch) => store.updateSpace(activeSpace.id, patch)}
            onOpenUpgrade={openUpgrade}
            onHistoryBlocked={() => openUpgrade('history')}
            pendingExpenseDraft={
              pendingExpenseDraft?.spaceId === activeSpace.id
                ? pendingExpenseDraft.draft
                : null
            }
            onConsumePendingExpenseDraft={() => setPendingExpenseDraft(null)}
          />
        ) : mainView === 'ahorros' ? (
          <SavingsSection
            hubSpace={moduleHub}
            members={householdMembers}
            planTier={planTier}
            onOpenUpgrade={() => openUpgrade('savings')}
            defaultMemberId={myUid}
            onAddGoal={store.addSavingsGoal}
            onRemoveGoal={store.removeSavingsGoal}
            onAddMovement={store.addSavingsMovement}
            onRemoveMovement={store.removeSavingsMovement}
          />
        ) : mainView === 'cotizaciones' ? (
          <WishlistSection
            hubSpace={moduleHub}
            members={householdMembers}
            expenseSpaces={visibleSpaces}
            planTier={planTier}
            onOpenUpgrade={() => openUpgrade('wishlist')}
            onAddItem={store.addWishlistItem}
            onUpdateItem={store.updateWishlistItem}
            onRemoveItem={store.removeWishlistItem}
            onAddQuote={store.addWishlistQuote}
            onRemoveQuote={store.removeWishlistQuote}
            onRegisterExpense={registerWishlistExpense}
            defaultPaidById={myUid}
          />
        ) : mainView === 'espacios' ? (
          <section className="panel welcome">
            {visibleSpaces.length === 0 ? (
              <>
                <div className="welcome-brand">
                  <BrandLogo size="hero" showWordmark />
                </div>
                <p>
                  Arma un espacio para el hogar o un viaje, o invita a la familia
                  para compartir la cuenta.
                </p>
                <div className="welcome-actions">
                  <button
                    type="button"
                    className="btn btn-primary"
                    onClick={() => openSpaceForm()}
                  >
                    Crear primer espacio
                  </button>
                  {canOpenHousehold ? (
                    <button
                      type="button"
                      className="btn btn-family"
                      onClick={openHousehold}
                    >
                      Invitar a la familia
                    </button>
                  ) : null}
                  <button
                    type="button"
                    className="btn btn-secondary"
                    onClick={() => setShowPrivacy(true)}
                  >
                    Ajustes
                  </button>
                  <InstallButton />
                </div>
              </>
            ) : (
              <>
                <h1>Elige un espacio</h1>
                <p>O crea uno nuevo para empezar a cargar gastos.</p>
              </>
            )}
          </section>
        ) : null}
      </div>

      {showSpaceForm ? (
        <SpaceFormModal
          onClose={() => {
            setShowSpaceForm(false)
            setSpaceFormDefaults(undefined)
          }}
          canCreatePersonal={
            Boolean(myKey || myUid) && tierIncludesFeature(planTier, 'personalSpaces')
          }
          showPersonalUpgrade={
            Boolean(myKey || myUid) && !tierIncludesFeature(planTier, 'personalSpaces')
          }
          onOpenUpgrade={() => openUpgrade('personalSpaces')}
          defaultCurrency={resolveDefaultCurrency({
            profileCurrency: tenant.profile?.defaultCurrency,
            localCurrency: store.localIdentity?.defaultCurrency,
          })}
          allSpaces={visibleSpaces}
          defaults={spaceFormDefaults}
          onCreate={(input) =>
            store.createSpace(
              input,
              myKey,
              myUid,
              input.currency,
              creatorMember,
            )
          }
        />
      ) : null}

      {showDefaultCurrency ? (
        <DefaultCurrencyModal
          required
          onComplete={(currency) => {
            setDefaultCurrency(currency)
            setShowDefaultCurrency(false)
          }}
        />
      ) : null}

      {showPrivacy ? (
        <PrivacyModal
          onClose={() => setShowPrivacy(false)}
          profile={tenant.profile}
          onUpdateProfile={tenant.updateProfile}
          onEditLocalIdentity={
            localDevelopment
              ? () => {
                  setShowPrivacy(false)
                  setShowIdentitySetup(true)
                }
              : undefined
          }
          onLocalSignOut={
            localDevelopment
              ? () => {
                  setShowPrivacy(false)
                  setLocalSessionOpen(false)
                }
              : undefined
          }
          onOpenHousehold={
            canOpenHousehold
              ? () => {
                  setShowPrivacy(false)
                  setShowHousehold(true)
                }
              : undefined
          }
          onOpenPlans={() => {
            setShowPrivacy(false)
            openPlans()
          }}
          localDefaultCurrency={store.localIdentity?.defaultCurrency}
          onUpdateLocalCurrency={
            localDevelopment
              ? (currency) => {
                  const identity = store.localIdentity
                  if (!identity) return
                  setDefaultCurrency(currency)
                  store.setLocalIdentity({ ...identity, defaultCurrency: currency })
                }
              : undefined
          }
        />
      ) : null}

      {showIdentitySetup && !auth.cloudEnabled ? (
        <IdentitySetupModal
          initial={store.localIdentity}
          required={!myKey}
          onClose={() => setShowIdentitySetup(false)}
          onSave={(identity) => {
            if (identity.defaultCurrency) setDefaultCurrency(identity.defaultCurrency)
            store.setLocalIdentity(identity)
            setShowIdentitySetup(false)
          }}
        />
      ) : null}

      {showPlans ? (
        <PlanScreen
          household={tenant.activeHousehold}
          profile={tenant.profile}
          spaceCount={expenseSpacesList.length}
          effectiveTier={planTier}
          householdTier={householdTier}
          previewTier={previewTier}
          allowPreview={localDevelopment && !auth.cloudEnabled}
          onAssignPlan={tenant.setPlan}
          canAssignPlan={isPlatformAdmin(auth.user?.email)}
          onPreviewPlan={setPreviewTier}
          onClose={() => setShowPlans(false)}
        />
      ) : null}

      {showHousehold && tenant.activeHousehold && tenant.profile ? (
        <HouseholdModal
          household={tenant.activeHousehold}
          profile={tenant.profile}
          onInvite={tenant.invite}
          onRemove={tenant.removeMember}
          onAssignPlan={tenant.setPlan}
          canAssignPlan={isPlatformAdmin(auth.user?.email)}
          spaceCount={expenseSpacesList.length}
          onClose={() => setShowHousehold(false)}
        />
      ) : null}

      <nav className="app-dock" aria-label="Navegación principal">
        <button
          type="button"
          className={`dock-gastos${mainView === 'espacios' ? ' active' : ''}`}
          onClick={() => {
            if (mainView === 'espacios') {
              setSidebarOpen((v) => !v)
            } else {
              navigateModule('espacios')
            }
          }}
        >
          <AppIcon name="menu" size={20} className="ui-icon" />
          Espacios
        </button>
        <button
          type="button"
          className={`dock-ahorros${mainView === 'ahorros' ? ' active' : ''}${!planLimits.features.savings ? ' dock-locked' : ''}`}
          onClick={() => navigateModule('ahorros')}
        >
          {!planLimits.features.savings ? (
            <UiLock size={18} className="ui-icon ui-icon-lock" />
          ) : (
            <AppIcon name="target" size={20} className="ui-icon" />
          )}
          Ahorros
        </button>
        <button
          type="button"
          className={`dock-cotizaciones${mainView === 'cotizaciones' ? ' active' : ''}${!planLimits.features.wishlist ? ' dock-locked' : ''}`}
          onClick={() => navigateModule('cotizaciones')}
        >
          {!planLimits.features.wishlist ? (
            <UiLock size={18} className="ui-icon ui-icon-lock" />
          ) : (
            <AppIcon name="layout-grid" size={20} className="ui-icon" />
          )}
          Compras
        </button>
        <button
          type="button"
          className="dock-gasto"
          onClick={() => {
            navigateModule('espacios')
            if (!activeSpace) {
              openSpaceForm()
              return
            }
            setExpenseNudge((n) => n + 1)
          }}
        >
          <span aria-hidden="true">+</span>
          Gasto
        </button>
        <button
          type="button"
          className={`dock-familia${mainView === 'dashboard' ? ' active' : ''}`}
          onClick={() => navigateModule('dashboard')}
        >
          <AppIcon name="home" size={20} className="ui-icon" />
          Inicio
        </button>
        <button
          type="button"
          onClick={() => navigateModule('ajustes')}
        >
          <AppIcon name="settings" size={20} className="ui-icon" />
          Ajustes
        </button>
      </nav>

      {upgradeFeature ? (
        <UpgradeModal
          feature={upgradeFeature}
          planTier={planTier}
          onOpenPlans={openPlans}
          onClose={() => setUpgradeFeature(null)}
        />
      ) : null}
      </div>
    </div>
  )
}
