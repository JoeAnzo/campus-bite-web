'use client'

import Link from 'next/link'
import { useEffect, useRef, useState, type ChangeEvent, type FormEvent, type KeyboardEvent } from 'react'
import { Camera, Check, ChevronRight, CircleHelp, LoaderCircle, LogOut, Plus, ShieldCheck, UserRound, X } from 'lucide-react'
import { getApiErrorMessage, logout, patchProfile, type ProfileData } from '@/lib/django-api'

type Goal = 'remain-fit' | 'gain-weight'
type TagTone = 'allergy' | 'favorite'

type TagGroupProps = {
  id: string
  title: string
  tone: TagTone
  initialTags: string[]
  onChange: (tags: string[]) => Promise<void>
}

function TagGroup({ id, title, tone, initialTags, onChange }: TagGroupProps) {
  const [tags, setTags] = useState(initialTags)
  const [isAdding, setIsAdding] = useState(false)
  const [draft, setDraft] = useState('')
  const [announcement, setAnnouncement] = useState('')

  useEffect(() => setTags(initialTags), [initialTags])

  async function addTag(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const nextTag = draft.trim()

    if (!nextTag) {
      setAnnouncement('Enter a name before adding a tag.')
      return
    }

    if (tags.some((tag) => tag.toLowerCase() === nextTag.toLowerCase())) {
      setAnnouncement(`${nextTag} is already in ${title}.`)
      return
    }

    const nextTags = [...tags, nextTag]
    setTags(nextTags)
    setDraft('')
    setIsAdding(false)
    setAnnouncement(`${nextTag} added to ${title}.`)
    try {
      await onChange(nextTags)
    } catch {
      setTags(initialTags)
      setAnnouncement(`Could not save ${nextTag}.`)
    }
  }

  async function removeTag(tagToRemove: string) {
    const nextTags = tags.filter((tag) => tag !== tagToRemove)
    setTags(nextTags)
    setAnnouncement(`${tagToRemove} removed from ${title}.`)
    try {
      await onChange(nextTags)
    } catch {
      setTags(initialTags)
      setAnnouncement(`Could not remove ${tagToRemove}.`)
    }
  }

  function handleInputKeyDown(event: KeyboardEvent<HTMLInputElement>) {
    if (event.key === 'Enter' && (event.nativeEvent.isComposing || event.keyCode === 229)) {
      event.preventDefault()
    }
  }

  return (
    <section className={`profile-card tag-group-card ${tone}-tag-card`} aria-labelledby={`${id}-title`}>
      <h2 id={`${id}-title`} className="profile-card-title">{title}</h2>
      <div className={`profile-tag-list ${tone}-tag-list`} role="list" aria-label={title}>
        {tags.map((tag) => (
          <span className="profile-tag" role="listitem" key={tag}>
            <span>{tag}</span>
            <button
              className="profile-tag-remove"
              type="button"
              aria-label={`Remove ${tag}`}
              onClick={() => removeTag(tag)}
            >
              ×
            </button>
          </span>
        ))}
        {!isAdding && (
          <button
            className="profile-tag-add"
            type="button"
            onClick={() => setIsAdding(true)}
            aria-label={`Add ${tone === 'allergy' ? 'an allergy or exclusion' : 'a favorite food'}`}
          >
            <Plus size={13} aria-hidden="true" />
            <span>Add</span>
          </button>
        )}
        {isAdding && (
          <form className="profile-tag-add-form" onSubmit={addTag} aria-label={`Add to ${title}`}>
            <label className="sr-only" htmlFor={`${id}-new-tag`}>New {tone === 'allergy' ? 'allergy or exclusion' : 'favorite food'}</label>
            <input
              id={`${id}-new-tag`}
              type="text"
              value={draft}
              onChange={(event) => setDraft(event.target.value)}
              onKeyDown={handleInputKeyDown}
              placeholder="Add a tag"
              autoFocus
            />
            <button className="profile-tag-submit" type="submit">Add</button>
            <button
              className="profile-tag-cancel"
              type="button"
              aria-label={`Cancel adding to ${title}`}
              onClick={() => {
                setIsAdding(false)
                setDraft('')
              }}
            >
              <X size={14} aria-hidden="true" />
            </button>
          </form>
        )}
      </div>
      <p className="sr-only" role="status" aria-live="polite">{announcement}</p>
    </section>
  )
}

function ProfileIdentityCard({ profile, onProfileUpdated }: {
  profile: ProfileData | null
  onProfileUpdated: (profile: ProfileData) => void
}) {
  const [name, setName] = useState('')
  const [email, setEmail] = useState('')
  const [avatarUrl, setAvatarUrl] = useState<string | null>(null)
  const [photoMessage, setPhotoMessage] = useState('')
  const [requestError, setRequestError] = useState('')
  const [isLoading, setIsLoading] = useState(!profile)
  const [isSaving, setIsSaving] = useState(false)
  const [isEditing, setIsEditing] = useState(false)
  const [isSigningOut, setIsSigningOut] = useState(false)
  const photoInputRef = useRef<HTMLInputElement>(null)
  const initials = name.trim().split(/\s+/).filter(Boolean).slice(0, 2).map((part) => part[0]).join('').toUpperCase()

  useEffect(() => {
    if (profile) {
      setName(profile.full_name)
      setEmail(profile.email)
      setAvatarUrl(profile.avatar_url)
      setIsLoading(false)
    }
  }, [profile])

  async function handlePhotoChange(event: ChangeEvent<HTMLInputElement>) {
    const input = event.currentTarget
    const file = input.files?.[0]
    if (!file) return

    const supportedTypes = ['image/jpeg', 'image/png', 'image/webp']
    if (!supportedTypes.includes(file.type)) {
      setPhotoMessage('Choose a JPG, PNG, or WebP image.')
      input.value = ''
      return
    }

    if (file.size > 5 * 1024 * 1024) {
      setPhotoMessage('Choose an image smaller than 5 MB.')
      input.value = ''
      return
    }

    const formData = new FormData()
    formData.append('avatar', file)
    setIsSaving(true)
    setRequestError('')
    try {
      const profile = await patchProfile(formData)
      onProfileUpdated(profile)
      setAvatarUrl(profile.avatar_url)
      setPhotoMessage('Profile photo updated.')
    } catch (error) {
      setRequestError(getApiErrorMessage(error, 'Could not upload your profile photo.'))
    } finally {
      setIsSaving(false)
      input.value = ''
    }
  }

  async function saveProfile(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setIsSaving(true)
    setRequestError('')
    try {
      const profile: ProfileData = await patchProfile({ full_name: name })
      onProfileUpdated(profile)
      setName(profile.full_name)
      setEmail(profile.email)
      setAvatarUrl(profile.avatar_url)
      setPhotoMessage('Profile details saved.')
    } catch (error) {
      setRequestError(getApiErrorMessage(error, 'Could not save your profile details.'))
    } finally {
      setIsSaving(false)
    }
  }

  async function handleSignOut() {
    setIsSigningOut(true)
    setRequestError('')
    try {
      await logout()
      window.location.assign('/login')
    } catch (error) {
      setRequestError(getApiErrorMessage(error, 'Could not sign out.'))
      setIsSigningOut(false)
    }
  }

  return (
    <>
      <section className="profile-card profile-identity-card" aria-labelledby="profile-identity-title">
        <div className="profile-identity-top">
          <div className="profile-photo-control">
            <label className="profile-photo-picker" htmlFor="profile-photo">
              {avatarUrl ? (
                <img
                  src={avatarUrl}
                  alt={name ? `${name} profile photo` : 'Profile photo preview'}
                />
              ) : (
                <span className="profile-photo-fallback" aria-hidden="true">
                  {initials || <UserRound size={24} strokeWidth={1.7} />}
                </span>
              )}
            </label>
            <input
              ref={photoInputRef}
              id="profile-photo"
              className="profile-photo-input"
              type="file"
              accept="image/jpeg,image/png,image/webp"
              aria-label="Upload profile picture"
              aria-describedby="profile-photo-help"
              onChange={handlePhotoChange}
              disabled={isSaving}
            />
            <button
              className="profile-photo-camera"
              type="button"
              aria-label="Change profile photo"
              onClick={() => photoInputRef.current?.click()}
              disabled={isSaving}
            >
              {isSaving ? <LoaderCircle size={13} className="animate-spin" /> : <Camera size={13} />}
            </button>
          </div>
          <div className="profile-identity-copy">
            <h2 id="profile-identity-title" className="profile-card-title">{name.trim() || (isLoading ? 'Loading profile…' : 'Your profile')}</h2>
            <p className="profile-identity-caption">{email.trim() || 'Personalize your Campus Bite experience'}</p>
          </div>
        </div>
        <p id="profile-photo-help" className="sr-only" role="status" aria-live="polite">{photoMessage}</p>
        {requestError && <p className="profile-identity-note" role="alert">{requestError}</p>}
      </section>

      <section className="profile-section" aria-labelledby="profile-account-title">
        <h2 id="profile-account-title" className="profile-section-title">Account</h2>
        <div className="profile-section-panel">
          <button
            className="profile-setting-row"
            type="button"
            aria-expanded={isEditing}
            aria-controls="profile-identity-editor"
            onClick={() => setIsEditing((current) => !current)}
          >
            <span className="profile-setting-icon" aria-hidden="true"><UserRound size={18} /></span>
            <span className="profile-setting-copy">
              <span className="profile-setting-label">Manage Profile</span>
              <span className="profile-setting-description">Update your name or photo</span>
            </span>
            <ChevronRight className={`profile-setting-chevron${isEditing ? ' is-open' : ''}`} size={17} aria-hidden="true" />
          </button>
          <form className="profile-identity-editor" id="profile-identity-editor" hidden={!isEditing} onSubmit={saveProfile}>
              <div className="profile-identity-fields">
                <label className="profile-identity-field" htmlFor="profile-name">
                  <span>Full name</span>
                  <input
                    id="profile-name"
                    type="text"
                    autoComplete="name"
                    maxLength={80}
                    placeholder="Your full name"
                    value={name}
                    onChange={(event) => setName(event.target.value)}
                  />
                </label>
                <label className="profile-identity-field" htmlFor="profile-email">
                  <span>Email address (managed by your account)</span>
                  <input
                    id="profile-email"
                    type="email"
                    autoComplete="email"
                    maxLength={254}
                    placeholder="you@example.com"
                    value={email}
                    readOnly
                    aria-describedby="profile-email-help"
                  />
                  <span id="profile-email-help" className="sr-only">Email changes are managed through account verification.</span>
                </label>
              </div>
              <p className="profile-identity-note" role="status" aria-live="polite">{photoMessage}</p>
              <button className="food-modal-submit" type="submit" disabled={isSaving || isLoading}>
                {isSaving && <LoaderCircle size={17} className="animate-spin" aria-hidden="true" />}
                {isSaving ? 'Saving…' : 'Save profile'}
              </button>
          </form>
          <Link className="profile-setting-row" href="/login">
            <span className="profile-setting-icon" aria-hidden="true"><ShieldCheck size={18} /></span>
            <span className="profile-setting-copy">
              <span className="profile-setting-label">Password &amp; Security</span>
              <span className="profile-setting-description">Sign in or create an account</span>
            </span>
            <ChevronRight className="profile-setting-chevron" size={17} aria-hidden="true" />
          </Link>
          <div className="profile-auth-actions" aria-label="Authentication options">
            <button className="profile-signout-button" type="button" disabled={!profile || isSigningOut} onClick={handleSignOut} aria-describedby="profile-auth-note">
              <LogOut size={15} aria-hidden="true" />
              <span>{isSigningOut ? 'Signing out…' : 'Sign Out'}</span>
            </button>
            <p id="profile-auth-note" className="profile-auth-note">
              {profile ? 'Sign out of this device.' : 'Connect an account to enable sign out.'}
            </p>
          </div>
        </div>
      </section>
    </>
  )
}

export function ProfileView({
  profile,
  onProfileUpdated,
  onProfilePatch,
  budgetAmount,
  onBudgetAmountChange,
  onBudgetAmountSave,
  budgetPeriod,
  onBudgetPeriodChange,
}: {
  profile: ProfileData | null
  onProfileUpdated: (profile: ProfileData) => void
  onProfilePatch: (patch: Partial<Pick<ProfileData, 'diet_goal' | 'budget_period' | 'allergies' | 'favorite_foods'>>) => Promise<void>
  budgetAmount: string
  onBudgetAmountChange: (amount: string) => void
  onBudgetAmountSave: (amount: string) => Promise<void>
  budgetPeriod: 'daily' | 'weekly' | 'monthly'
  onBudgetPeriodChange: (period: 'daily' | 'weekly' | 'monthly') => void
}) {
  const goal: Goal = profile?.diet_goal === 'gain_weight' ? 'gain-weight' : 'remain-fit'
  const [preferenceError, setPreferenceError] = useState('')

  async function updateGoal(nextGoal: Goal) {
    setPreferenceError('')
    try {
      await onProfilePatch({ diet_goal: nextGoal === 'remain-fit' ? 'remain_fit' : 'gain_weight' })
    } catch (error) {
      setPreferenceError(getApiErrorMessage(error, 'Could not save this preference.'))
    }
  }

  async function updateBudgetPeriod(period: 'daily' | 'weekly' | 'monthly') {
    setPreferenceError('')
    try {
      await onProfilePatch({ budget_period: period })
    } catch (error) {
      setPreferenceError(getApiErrorMessage(error, 'Could not save this budget period.'))
    }
  }

  async function saveProfileBudget(amount: string) {
    setPreferenceError('')
    try {
      await onBudgetAmountSave(amount)
    } catch (error) {
      setPreferenceError(getApiErrorMessage(error, 'Could not save this budget.'))
    }
  }

  return (
    <div className="profile-view">
      <header className="profile-header">
        <h1>Profile</h1>
      </header>

      <main className="screen-content profile-screen" aria-label="Profile and food preferences">
        <div className="profile-card-stack">
          <ProfileIdentityCard profile={profile} onProfileUpdated={onProfileUpdated} />

          <section className="profile-section profile-preferences-section" aria-labelledby="profile-preferences-title">
            <h2 id="profile-preferences-title" className="profile-section-title">Preferences</h2>
            <div className="profile-section-panel">
              <fieldset className="profile-card profile-goal-card">
                <legend className="profile-card-title">Diet Goals</legend>
                <div className="profile-goal-options">
                  <label className={`profile-goal-option${goal === 'remain-fit' ? ' is-selected' : ''}`}>
                    <input
                      type="radio"
                      name="diet-goal"
                      value="remain-fit"
                      checked={goal === 'remain-fit'}
                      onChange={() => updateGoal('remain-fit')}
                    />
                    <span className="profile-goal-check" aria-hidden="true">
                      {goal === 'remain-fit' && <Check size={13} strokeWidth={3} />}
                    </span>
                    <span>Remain Fit</span>
                  </label>
                  <label className={`profile-goal-option${goal === 'gain-weight' ? ' is-selected' : ''}`}>
                    <input
                      type="radio"
                      name="diet-goal"
                      value="gain-weight"
                      checked={goal === 'gain-weight'}
                      onChange={() => updateGoal('gain-weight')}
                    />
                    <span className="profile-goal-check" aria-hidden="true">
                      {goal === 'gain-weight' && <Check size={13} strokeWidth={3} />}
                    </span>
                    <span>Gain Weight</span>
                  </label>
                </div>
              </fieldset>

              <section className="profile-card profile-budget-card" aria-labelledby="profile-budget-title">
                <div className="profile-budget-heading">
                  <label id="profile-budget-title" className="profile-card-title" htmlFor="profile-budget-amount">
                    {`${budgetPeriod[0].toUpperCase()}${budgetPeriod.slice(1)} Food Budget`}
                  </label>
                  <label className="sr-only" htmlFor="profile-budget-period">Budget period</label>
                  <select
                    id="profile-budget-period"
                    className="profile-budget-period-select"
                    value={budgetPeriod}
                    onChange={(event) => updateBudgetPeriod(event.target.value as 'daily' | 'weekly' | 'monthly')}
                  >
                    <option value="daily">Daily</option>
                    <option value="weekly">Weekly</option>
                    <option value="monthly">Monthly</option>
                  </select>
                </div>
                <div className="profile-budget-input-wrap">
                  <input
                    id="profile-budget-amount"
                    className="profile-budget-input"
                    type="text"
                    inputMode="numeric"
                    pattern="[0-9]*"
                    value={budgetAmount}
                    onChange={(event) => onBudgetAmountChange(event.target.value.replace(/\D/g, ''))}
                    onBlur={() => {
                      const amount = budgetAmount.replace(/\D/g, '')
                      onBudgetAmountChange(amount ? (Number(amount) || 0).toLocaleString('en-US') : '')
                      if (amount) void saveProfileBudget(amount)
                    }}
                    aria-describedby="profile-budget-currency"
                  />
                  <span id="profile-budget-currency">UGX</span>
                </div>
              </section>

              {preferenceError && <p className="profile-identity-note" role="alert">{preferenceError}</p>}

              <TagGroup
                id="allergies"
                title="Allergies & Exclusions"
                tone="allergy"
                initialTags={profile?.allergies ?? []}
                onChange={(allergies) => onProfilePatch({ allergies })}
              />

              <TagGroup
                id="favorites"
                title="Favorite Foods"
                tone="favorite"
                initialTags={profile?.favorite_foods ?? []}
                onChange={(favorite_foods) => onProfilePatch({ favorite_foods })}
              />
            </div>
          </section>

          <section className="profile-section profile-support-section" aria-labelledby="profile-support-title">
            <h2 id="profile-support-title" className="profile-section-title">Support</h2>
            <div className="profile-section-panel">
              <details className="profile-about-details">
                <summary className="profile-setting-row">
                  <span className="profile-setting-icon" aria-hidden="true"><CircleHelp size={18} /></span>
                  <span className="profile-setting-copy">
                    <span className="profile-setting-label">Meal Planning Help</span>
                    <span className="profile-setting-description">Tips for a more personal plan</span>
                  </span>
                  <ChevronRight className="profile-setting-chevron" size={17} aria-hidden="true" />
                </summary>
                <p className="profile-about-copy">Set your diet goal, food budget, allergies, and favorite foods above to tailor your Campus Bite meal suggestions.</p>
              </details>
            </div>
          </section>
        </div>
      </main>
    </div>
  )
}
