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
import { BalancesOverview } from './components/BalancesOverview'
import { SettingsHome } from './components/SettingsHome'
import { AppSidebar } from './components/navigation/AppSidebar'
import { BottomDock } from './components/navigation/BottomDock'
import type { MainTab } from './components/navigation/types'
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
import { ArrowLeft } from 'lucide-react'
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
  'flex min-h-dvh min-h-[100dvh] flex-col bg-paper font-body text-ink antialiased [text-size-adjust:100%] bg-[radial-gradient(1100px_640px_at_0%_-8%,rgba(0,128,128,0.18),transparent_55%),radial-gradient(900px_560px_at_100%_0%,rgba(255,127,80,0.16),transparent_48%),radial-gradient(700px_480px_at_70%_100%,rgba(255,165,0,0.1),transparent_50%),linear-gradient(165deg,#eef6f6_0%,#f7f9f8_45%,#f3f1ec_100%)]'

const APP_SHELL_CLASS =
  'relative mx-auto flex w-full min-h-0 max-w-[70rem] flex-1 flex-col overflow-x-clip px-4 pt-4 pb-[calc(5.75rem+env(safe-area-inset-bottom,0px))] pl-[max(1rem,env(safe-area-inset-left,0px))] pr-[max(1rem,env(safe-area-inset-right,0px))] min-[861px]:pb-5'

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
  const [showPrivacy, setShowPrivacy] = useState(false)
  const [showIdentitySetup, setShowIdentitySetup] = useState(false)
  const [showHousehold, setShowHousehold] = useState(false)
  const [showPlans, setShowPlans] = useState(false)
  const [showDefaultCurrency, setShowDefaultCurrency] = useState(false)
  const [localSessionOpen, setLocalSessionOpen] = useState(true)
  const [spaceQuery, setSpaceQuery] = useState('')
  const [unlocked, setUnlocked] = useState(() => isUnlocked())
  const [expenseNudge, setExpenseNudge] = useState(0)
  const [mainView, setMainView] = useState<MainTab>('dashboard')
  const [requestedSpaceTab, setRequestedSpaceTab] = useState<
    'resumen' | 'gastos' | 'personas' | 'saldos' | null
  >(null)
  const [mobileSpaceDetail, setMobileSpaceDetail] = useState(false)
  const [isDesktopLayout, setIsDesktopLayout] = useState(() =>
    typeof window !== 'undefined'
      ? window.matchMedia('(min-width: 861px)').matches
      : true,
  )

  useEffect(() => {
    const media = window.matchMedia('(min-width: 861px)')
    const update = () => setIsDesktopLayout(media.matches)
    update()
    media.addEventListener('change', update)
    return () => media.removeEventListener('change', update)
  }, [])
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
  }
  const openPlans = () => {
    setShowPlans(true)
  }
  const openUpgrade = (feature: UpgradeFeature) => {
    setUpgradeFeature(feature)
  }

  const navigateMain = (view: MainTab) => {
    setMainView(view)
    if (view !== 'espacios') setMobileSpaceDetail(false)
    window.scrollTo({ top: 0, behavior: 'smooth' })
  }

  const resolveExpenseTargetSpace = () => {
    const pickLeaf = (id: string | null) => {
      if (!id) return null
      const space = visibleSpaces.find((item) => item.id === id)
      if (!space || isFolderSpace(space)) return null
      return space
    }
    return (
      pickLeaf(store.activeSpaceId) ??
      expenseSpacesList.find((space) => !isFolderSpace(space)) ??
      null
    )
  }

  const handleGlobalAddExpense = () => {
    const target = resolveExpenseTargetSpace()
    if (!target) {
      if (
        confirm(
          'Primero necesitas un espacio con gastos. ¿Quieres crear uno ahora?',
        )
      ) {
        openSpaceForm()
      }
      return
    }
    store.setActiveSpaceId(target.id)
    setMainView('espacios')
    setMobileSpaceDetail(true)
    setExpenseNudge((value) => value + 1)
  }

  const openSpaceSaldos = (spaceId: string) => {
    store.setActiveSpaceId(spaceId)
    setMainView('espacios')
    setMobileSpaceDetail(true)
    setRequestedSpaceTab('saldos')
  }

  const selectSpace = (spaceId: string) => {
    store.setActiveSpaceId(spaceId)
    setMobileSpaceDetail(true)
  }

  const planLimits = limitsFor(planTier)

  const goHome = () => navigateMain('dashboard')

  const showMobileSpacePicker =
    mainView === 'espacios' && !mobileSpaceDetail && !isDesktopLayout

  const showMobileSpaceBack =
    mainView === 'espacios' && mobileSpaceDetail && !isDesktopLayout

  const showSpaceDetail =
    mainView === 'espacios' &&
    Boolean(activeSpace) &&
    (isDesktopLayout || mobileSpaceDetail)

  const espaciosSpacesSidebar = (
    <>
      {tenant.households.length > 1 ? (
        <label className="flex flex-col gap-1 text-xs font-semibold text-muted">
          Hogar
          <select
            className="rounded-brand-sm border border-line bg-paper px-2 py-1.5 text-sm text-ink"
            value={tenant.activeHouseholdId ?? ''}
            onChange={(event) => tenant.setActiveHouseholdId(event.target.value)}
          >
            {tenant.households.map((household) => (
              <option key={household.id} value={household.id}>
                {household.name}
              </option>
            ))}
          </select>
        </label>
      ) : null}
      <div className="text-xs font-bold uppercase tracking-wide text-muted">Carpetas</div>
      <label className="block">
        <span className="sr-only">Buscar espacio</span>
        <input
          type="search"
          className="w-full rounded-brand-sm border border-line bg-paper px-2.5 py-2 text-sm"
          value={spaceQuery}
          onChange={(event) => setSpaceQuery(event.target.value)}
          placeholder="Buscar…"
        />
      </label>
      <div className="min-h-0 flex-1 overflow-y-auto">
        {visibleSpaces.length === 0 ? (
          <p className="text-center text-xs text-muted">Sin espacios todavía.</p>
        ) : (
          <GroupedSpaceList
            spaces={visibleSpaces}
            activeSpaceId={store.activeSpaceId}
            query={spaceQuery}
            onSelect={selectSpace}
            onCreateInFolder={(folderId, childKind) =>
              openSpaceForm({ kind: childKind, parentSpaceId: folderId })
            }
          />
        )}
      </div>
    </>
  )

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
      <header className="mb-3 flex flex-wrap items-center justify-between gap-3 border-b border-line pb-3">
        <div className="flex min-w-0 flex-1 items-center gap-2">
          <BrandLogo size="md" showWordmark onHomeClick={goHome} />
          <div className="min-w-0">
            {canOpenHousehold ? (
              <button
                type="button"
                className="truncate text-left text-xs font-medium text-muted hover:text-teal"
                onClick={openHousehold}
              >
                {tenant.activeHousehold?.name ?? 'Mi hogar'}
                {householdLimits ? ` · ${householdLimits.label}` : ''}
              </button>
            ) : (
              <p className="text-xs text-muted">
                {store.localIdentity?.name
                  ? `Local · ${store.localIdentity.name}`
                  : BRAND.tagline}
              </p>
            )}
          </div>
        </div>
        <button
          type="button"
          className="hidden shrink-0 rounded-brand-sm border border-line px-3 py-1.5 text-xs font-semibold text-ink-soft hover:border-teal/30 min-[861px]:inline-flex"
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
          + Carpeta
        </button>
      </header>

      <div className="flex min-h-0 flex-1 gap-4 min-[861px]:gap-5">
        <AppSidebar
          active={mainView}
          onSelect={navigateMain}
          onAddExpense={handleGlobalAddExpense}
          children={mainView === 'espacios' ? espaciosSpacesSidebar : null}
          footer={
            mainView === 'espacios' ? (
              <button
                type="button"
                className="w-full rounded-brand-sm border border-teal/30 bg-teal/5 py-2 text-xs font-semibold text-teal"
                onClick={() => openSpaceForm()}
              >
                + Nueva carpeta / espacio
              </button>
            ) : null
          }
        />

        <main className="min-h-0 min-w-0 flex-1 pb-2">
          {showMobileSpaceBack ? (
            <button
              type="button"
              className="mb-3 inline-flex items-center gap-1.5 text-sm font-semibold text-teal min-[861px]:hidden"
              onClick={() => setMobileSpaceDetail(false)}
            >
              <ArrowLeft size={18} aria-hidden />
              Todos los espacios
            </button>
          ) : null}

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
              selectSpace(spaceId)
              navigateMain('espacios')
            }}
            onOpenSavings={() => openUpgrade('savings')}
            onOpenWishlist={() => openUpgrade('wishlist')}
          />
        ) : mainView === 'dashboard' ? (
          <section className="rounded-brand border border-line bg-surface-solid p-5 shadow-sm">
            <h1 className="font-display text-2xl font-bold text-ink">Inicio</h1>
            <p className="mt-1 text-sm text-muted">Resumen del hogar y accesos rápidos.</p>
            {visibleSpaces.length === 0 ? (
              <button
                type="button"
                className="mt-4 rounded-brand-sm bg-teal px-4 py-2 text-sm font-semibold text-white"
                onClick={() => openSpaceForm()}
              >
                Crear primer espacio
              </button>
            ) : (
              <button
                type="button"
                className="mt-4 rounded-brand-sm bg-teal px-4 py-2 text-sm font-semibold text-white"
                onClick={() => navigateMain('espacios')}
              >
                Ver espacios
              </button>
            )}
          </section>
        ) : mainView === 'saldos' ? (
          <BalancesOverview
            spaces={visibleSpaces}
            onOpenSpaceSaldos={openSpaceSaldos}
          />
        ) : mainView === 'ajustes' ? (
          <SettingsHome
            planLabel={planLimits.label}
            householdName={tenant.activeHousehold?.name}
            canOpenHousehold={canOpenHousehold}
            onOpenSettings={() => setShowPrivacy(true)}
            onOpenHousehold={openHousehold}
            onOpenPlans={openPlans}
            localDevelopment={localDevelopment}
            onResetDemo={
              localDevelopment
                ? () => {
                    if (
                      confirm(
                        '¿Restablecer datos de ejemplo? Se perderán los cambios locales.',
                      )
                    ) {
                      store.resetDemo()
                    }
                  }
                : undefined
            }
          />
        ) : mainView === 'espacios' && showMobileSpacePicker ? (
          <div className="flex flex-col gap-3 min-[861px]:hidden">
            <h1 className="font-display text-xl font-bold text-ink">Espacios</h1>
            {espaciosSpacesSidebar}
            <button
              type="button"
              className="rounded-brand-sm border border-teal/30 py-2 text-sm font-semibold text-teal"
              onClick={() => openSpaceForm()}
            >
              + Nueva carpeta / espacio
            </button>
          </div>
        ) : mainView === 'espacios' && activeSpace && isFolderSpace(activeSpace) ? (
          <SpaceFolderView
            folder={activeSpace}
            children={childSpacesOf(visibleSpaces, activeSpace.id)}
            onOpenChild={(spaceId) => selectSpace(spaceId)}
            onCreateChild={() => {
              const childKind = childKindForFolder(activeSpace.kind) ?? 'viaje'
              openSpaceForm({ kind: childKind, parentSpaceId: activeSpace.id })
            }}
            onDeleteFolder={() => store.deleteSpace(activeSpace.id)}
          />
        ) : showSpaceDetail && activeSpace ? (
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
            navigateTab={requestedSpaceTab}
            onNavigateTabConsumed={() => setRequestedSpaceTab(null)}
          />
        ) : mainView === 'espacios' && visibleSpaces.length === 0 ? (
          <section className="rounded-brand border border-dashed border-line bg-surface-solid p-6 text-center">
            <BrandLogo size="hero" showWordmark />
            <p className="mt-4 text-sm text-muted">
              Crea tu primera carpeta: hogar, viajes o salidas. El botón + sirve
              para cargar gastos en cuanto exista un espacio.
            </p>
            <button
              type="button"
              className="mt-4 rounded-brand-sm bg-teal px-4 py-2 text-sm font-semibold text-white"
              onClick={() => openSpaceForm()}
            >
              Crear espacio
            </button>
          </section>
        ) : null}
        </main>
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

      <BottomDock
        active={mainView}
        onSelect={navigateMain}
        onAddExpense={handleGlobalAddExpense}
      />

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
