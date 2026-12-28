'use client'

import Link from 'next/link'
import { useEffect, useState, type ChangeEvent, type FormEvent, type KeyboardEvent } from 'react'
import { Camera, Check, ChevronRight, CircleHelp, LoaderCircle, LogOut, Plus, ShieldCheck, UserRound, X } from 'lucide-react'
import { getApiErrorMessage, getProfile, patchProfile, type ProfileData } from '@/lib/django-api'

type Goal = 'remain-fit' | 'gain-weight'
type TagTone = 'allergy' | 'favorite'

type TagGroupProps = {
  id: string
  title: string
  tone: TagTone
  initialTags: string[]
}

function TagGroup({ id, title, tone, initialTags }: TagGroupProps) {
  const [tags, setTags] = useState(initialTags)
  const [isAdding, setIsAdding] = useState(false)
  const [draft, setDraft] = useState('')
  const [announcement, setAnnouncement] = useState('')

  function addTag(event: FormEvent<HTMLFormElement>) {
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

    setTags((current) => [...current, nextTag])
    setDraft('')
    setIsAdding(false)
    setAnnouncement(`${nextTag} added to ${title}.`)
  }

  function removeTag(tagToRemove: string) {
    setTags((current) => current.filter((tag) => tag !== tagToRemove))
    setAnnouncement(`${tagToRemove} removed from ${title}.`)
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

function ProfileIdentityCard() {
  const [name, setName] = useState('')
  const [email, setEmail] = useState('')
  const [avatarUrl, setAvatarUrl] = useState<string | null>(null)
  const [photoMessage, setPhotoMessage] = useState('')
  const [requestError, setRequestError] = useState('')
  const [isLoading, setIsLoading] = useState(true)
  const [isSaving, setIsSaving] = useState(false)
  const [isEditing, setIsEditing] = useState(false)
  const initials = name.trim().split(/\s+/).filter(Boolean).slice(0, 2).map((part) => part[0]).join('').toUpperCase()

  useEffect(() => {
    let active = true
    getProfile()
      .then((profile) => {
        if (!active) return
        setName(profile.full_name)
        setEmail(profile.email)
        setAvatarUrl(profile.avatar_url)
      })
      .catch((error: unknown) => {
        if (active) setRequestError(getApiErrorMessage(error, 'Could not load your profile.'))
      })
      .finally(() => {
        if (active) setIsLoading(false)
      })
    return () => { active = false }
  }, [])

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
              <span className="profile-photo-change" aria-hidden="true">
                {isSaving ? <LoaderCircle size={12} className="animate-spin" /> : <Camera size={12} />}
              </span>
            </label>
            <input
              id="profile-photo"
              className="profile-photo-input"
              type="file"
              accept="image/jpeg,image/png,image/webp"
              aria-label="Upload profile picture"
              aria-describedby="profile-photo-help"
              onChange={handlePhotoChange}
              disabled={isSaving}
            />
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
            <button className="profile-signout-button" type="button" disabled aria-describedby="profile-auth-note">
              <LogOut size={15} aria-hidden="true" />
              <span>Sign Out</span>
            </button>
            <p id="profile-auth-note" className="profile-auth-note">
              Sign out will be available once your account session is connected.
            </p>
          </div>
        </div>
      </section>
    </>
  )
}

export function ProfileView({
  budgetAmount,
  onBudgetAmountChange,
  budgetPeriod,
}: {
  budgetAmount: string
  onBudgetAmountChange: (amount: string) => void
  budgetPeriod: 'daily' | 'weekly' | 'monthly'
}) {
  const [goal, setGoal] = useState<Goal>('gain-weight')

  return (
    <div className="profile-view">
      <header className="profile-header">
        <h1>Profile</h1>
      </header>

      <main className="screen-content profile-screen" aria-label="Profile and food preferences">
        <div className="profile-card-stack">
          <ProfileIdentityCard />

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
                      onChange={() => setGoal('remain-fit')}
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
                      onChange={() => setGoal('gain-weight')}
                    />
                    <span className="profile-goal-check" aria-hidden="true">
                      {goal === 'gain-weight' && <Check size={13} strokeWidth={3} />}
                    </span>
                    <span>Gain Weight</span>
                  </label>
                </div>
              </fieldset>

              <section className="profile-card profile-budget-card" aria-labelledby="profile-budget-title">
                <label id="profile-budget-title" className="profile-card-title" htmlFor="profile-budget-amount">
                  {`${budgetPeriod[0].toUpperCase()}${budgetPeriod.slice(1)} Food Budget`}
                </label>
                <div className="profile-budget-input-wrap">
                  <input
                    id="profile-budget-amount"
                    className="profile-budget-input"
                    type="text"
                    inputMode="numeric"
                    pattern="[0-9]*"
                    value={budgetAmount}
                    onChange={(event) => onBudgetAmountChange(event.target.value.replace(/\D/g, ''))}
                    onBlur={() => onBudgetAmountChange(budgetAmount ? (Number(budgetAmount.replace(/\D/g, '')) || 0).toLocaleString('en-US') : '')}
                    aria-describedby="profile-budget-currency"
                  />
                  <span id="profile-budget-currency">UGX</span>
                </div>
              </section>

              <TagGroup
                id="allergies"
                title="Allergies & Exclusions"
                tone="allergy"
                initialTags={['Shellfish', 'Lactose', 'Peanuts']}
              />

              <TagGroup
                id="favorites"
                title="Favorite Foods"
                tone="favorite"
                initialTags={['Eggs', 'Beans', 'Posho', 'Avocado', 'Groundnuts']}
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
