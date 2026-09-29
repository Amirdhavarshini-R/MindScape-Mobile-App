import { useEffect, useState } from 'react';
import { useAuth } from '@/lib/auth';
import { supabase } from '@/lib/supabase';
import { showToast } from '@/lib/toast';
import type { SupportContact } from '@/lib/types';
import { ArrowLeft, Plus, Phone, Mail, Heart, X, Trash2, Star, AlertCircle, MessageSquare, MapPin } from 'lucide-react';

interface Props {
  onBack: () => void;
}

const EMOJIS = ['💙', '💚', '💛', '🧡', '💜', '🤎', '🌹', '🌸', '🦋', '⭐', '🌟', '💫'];

export default function SupportCircle({ onBack }: Props) {
  const { user } = useAuth();
  const [contacts, setContacts] = useState<SupportContact[]>([]);
  const [loading, setLoading] = useState(true);
  const [showForm, setShowForm] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [name, setName] = useState('');
  const [phone, setPhone] = useState('');
  const [email, setEmail] = useState('');
  const [relationship, setRelationship] = useState('');
  const [emoji, setEmoji] = useState('💙');
  const [isPrimary, setIsPrimary] = useState(false);
  const [saving, setSaving] = useState(false);
  const [shareLocationFor, setShareLocationFor] = useState<SupportContact | null>(null);
  const [locationStatus, setLocationStatus] = useState<'idle' | 'loading' | 'success' | 'error'>('idle');
  const [locationLink, setLocationLink] = useState('');
  const [showLocationModal, setShowLocationModal] = useState(false);

  async function shareLocation(contact: SupportContact) {
    setShareLocationFor(contact);
    setShowLocationModal(true);
    setLocationStatus('loading');
    setLocationLink('');

    if (!navigator.geolocation) {
      setLocationStatus('error');
      return;
    }

    navigator.geolocation.getCurrentPosition(
      (pos) => {
        const { latitude, longitude } = pos.coords;
        const link = `https://www.google.com/maps?q=${latitude},${longitude}`;
        setLocationLink(link);
        setLocationStatus('success');
      },
      () => {
        setLocationStatus('error');
      },
      { enableHighAccuracy: true, timeout: 10000 }
    );
  }

  function copyLocationLink() {
    if (!locationLink) return;
    navigator.clipboard.writeText(locationLink).then(() => {
      showToast('Location link copied!', 'success');
    });
  }

  function sendLocationViaSms() {
    if (!locationLink || !shareLocationFor?.phone) return;
    const smsBody = encodeURIComponent(`I'm sharing my location with you: ${locationLink}`);
    window.open(`sms:${shareLocationFor.phone}?body=${smsBody}`, '_blank');
  }

  function sendLocationViaEmail() {
    if (!locationLink || !shareLocationFor?.email) return;
    const subject = encodeURIComponent('My location');
    const body = encodeURIComponent(`I'm sharing my location with you: ${locationLink}`);
    window.open(`mailto:${shareLocationFor.email}?subject=${subject}&body=${body}`, '_blank');
  }

  useEffect(() => {
    if (!user) return;
    loadContacts();
  }, [user]);

  async function loadContacts() {
    if (!user) return;
    const { data } = await supabase
      .from('support_contacts')
      .select('*')
      .eq('user_id', user.id)
      .order('is_primary', { ascending: false })
      .order('created_at', { ascending: true });
    if (data) setContacts(data as SupportContact[]);
    setLoading(false);
  }

  function resetForm() {
    setName('');
    setPhone('');
    setEmail('');
    setRelationship('');
    setEmoji('💙');
    setIsPrimary(false);
    setEditingId(null);
  }

  function editContact(c: SupportContact) {
    setEditingId(c.id);
    setName(c.name);
    setPhone(c.phone);
    setEmail(c.email);
    setRelationship(c.relationship);
    setEmoji(c.emoji);
    setIsPrimary(c.is_primary);
    setShowForm(true);
  }

  async function save() {
    if (!user || !name.trim()) return;
    setSaving(true);

    if (isPrimary) {
      await supabase
        .from('support_contacts')
        .update({ is_primary: false })
        .eq('user_id', user.id)
        .eq('is_primary', true);
    }

    if (editingId) {
      const { error } = await supabase
        .from('support_contacts')
        .update({ name: name.trim(), phone: phone.trim(), email: email.trim(), relationship: relationship.trim(), emoji, is_primary: isPrimary })
        .eq('id', editingId);
      setSaving(false);
      if (error) {
        showToast('Could not update contact.', 'error');
      } else {
        showToast('Contact updated!', 'success');
        setShowForm(false);
        resetForm();
        loadContacts();
      }
    } else {
      const { data, error } = await supabase
        .from('support_contacts')
        .insert({
          user_id: user.id,
          name: name.trim(),
          phone: phone.trim(),
          email: email.trim(),
          relationship: relationship.trim(),
          emoji,
          is_primary: isPrimary,
        })
        .select()
        .maybeSingle();
      setSaving(false);
      if (error) {
        showToast('Could not add contact.', 'error');
      } else if (data) {
        showToast('Contact added to your circle!', 'success');
        setShowForm(false);
        resetForm();
        loadContacts();
      }
    }
  }

  async function deleteContact(id: string) {
    const { error } = await supabase.from('support_contacts').delete().eq('id', id);
    if (error) {
      showToast('Could not delete contact.', 'error');
    } else {
      setContacts((prev) => prev.filter((c) => c.id !== id));
      showToast('Contact removed', 'info');
    }
  }

  async function setPrimary(id: string) {
    if (!user) return;
    await supabase
      .from('support_contacts')
      .update({ is_primary: false })
      .eq('user_id', user.id)
      .eq('is_primary', true);
    await supabase
      .from('support_contacts')
      .update({ is_primary: true })
      .eq('id', id);
    loadContacts();
    showToast('Primary contact updated', 'success');
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-rose-50 to-pink-50/30">
      <header className="bg-white/80 backdrop-blur-md border-b border-slate-100 sticky top-0 z-10">
        <div className="max-w-2xl mx-auto px-5 py-4 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <button onClick={onBack} className="p-2 rounded-xl hover:bg-slate-100 text-slate-500">
              <ArrowLeft className="w-5 h-5" />
            </button>
            <h1 className="font-bold text-slate-800">Support Circle</h1>
          </div>
          {!showForm && (
            <button onClick={() => { resetForm(); setShowForm(true); }} className="flex items-center gap-1.5 px-3 py-2 rounded-xl bg-rose-500 text-white text-sm font-semibold hover:bg-rose-600">
              <Plus className="w-4 h-4" /> Add
            </button>
          )}
        </div>
      </header>

      <div className="max-w-2xl mx-auto px-5 py-6">
        <div className="bg-gradient-to-br from-rose-400 to-pink-500 rounded-3xl p-5 text-white shadow-lg shadow-rose-200/50 mb-6">
          <div className="flex items-center gap-3">
            <Heart className="w-8 h-8" />
            <div>
              <h2 className="font-bold text-lg">Your Trusted People</h2>
              <p className="text-sm text-white/80">Build a circle of people you can reach out to</p>
            </div>
          </div>
        </div>

        {showForm && (
          <div className="bg-white rounded-3xl p-5 shadow-sm border border-slate-100 mb-4 animate-scaleIn">
            <div className="flex items-center justify-between mb-4">
              <h3 className="font-bold text-slate-800 text-sm">{editingId ? 'Edit Contact' : 'New Contact'}</h3>
              <button onClick={() => { setShowForm(false); resetForm(); }} className="p-1.5 rounded-lg hover:bg-slate-100 text-slate-400">
                <X className="w-5 h-5" />
              </button>
            </div>
            <div className="space-y-3">
              <input
                type="text"
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="Name"
                className="w-full px-4 py-3 rounded-2xl border border-slate-200 text-sm text-slate-700 outline-none focus:border-rose-400"
              />
              <input
                type="text"
                value={relationship}
                onChange={(e) => setRelationship(e.target.value)}
                placeholder="Relationship (e.g. Parent, Friend, Therapist)"
                className="w-full px-4 py-3 rounded-2xl border border-slate-200 text-sm text-slate-700 outline-none focus:border-rose-400"
              />
              <input
                type="tel"
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                placeholder="Phone number (optional)"
                className="w-full px-4 py-3 rounded-2xl border border-slate-200 text-sm text-slate-700 outline-none focus:border-rose-400"
              />
              <input
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="Email (optional)"
                className="w-full px-4 py-3 rounded-2xl border border-slate-200 text-sm text-slate-700 outline-none focus:border-rose-400"
              />
              <div>
                <label className="text-xs font-semibold text-slate-400">Choose an emoji</label>
                <div className="flex flex-wrap gap-2 mt-1.5">
                  {EMOJIS.map((e) => (
                    <button
                      key={e}
                      onClick={() => setEmoji(e)}
                      className={`w-10 h-10 rounded-xl text-lg flex items-center justify-center transition-all ${
                        emoji === e ? 'bg-rose-100 ring-2 ring-rose-400' : 'bg-slate-50 hover:bg-slate-100'
                      }`}
                    >
                      {e}
                    </button>
                  ))}
                </div>
              </div>
              <button
                onClick={() => setIsPrimary(!isPrimary)}
                className={`w-full p-3.5 rounded-2xl border-2 transition-all flex items-center justify-between ${
                  isPrimary ? 'border-rose-400 bg-rose-50' : 'border-slate-200 bg-white'
                }`}
              >
                <div className="flex items-center gap-2">
                  <Star className={`w-4 h-4 ${isPrimary ? 'fill-rose-400 text-rose-400' : 'text-slate-300'}`} />
                  <span className="text-sm font-medium text-slate-600">Set as primary contact</span>
                </div>
                <div className={`w-10 h-6 rounded-full transition-colors ${isPrimary ? 'bg-rose-500' : 'bg-slate-200'} relative`}>
                  <div className={`absolute top-0.5 w-5 h-5 bg-white rounded-full shadow transition-all ${isPrimary ? 'left-4.5' : 'left-0.5'}`} />
                </div>
              </button>
              <div className="flex gap-3 pt-2">
                <button onClick={() => { setShowForm(false); resetForm(); }} className="flex-1 py-3 rounded-2xl border border-slate-200 text-slate-500 font-semibold text-sm hover:bg-slate-50">
                  Cancel
                </button>
                <button onClick={save} disabled={!name.trim() || saving} className="flex-1 py-3 rounded-2xl bg-rose-500 text-white font-semibold text-sm hover:bg-rose-600 disabled:opacity-40">
                  {saving ? 'Saving...' : editingId ? 'Update' : 'Add Contact'}
                </button>
              </div>
            </div>
          </div>
        )}

        {loading ? (
          <div className="flex justify-center py-12">
            <div className="w-8 h-8 border-2 border-rose-500 border-t-transparent rounded-full animate-spin" />
          </div>
        ) : contacts.length === 0 && !showForm ? (
          <div className="text-center py-12">
            <div className="text-5xl mb-4">💝</div>
            <p className="text-slate-400 text-sm">Your support circle is empty.</p>
            <p className="text-slate-300 text-xs mt-1">Add trusted people you can reach out to when you need support.</p>
          </div>
        ) : (
          <div className="space-y-3">
            {contacts.map((c) => (
              <div
                key={c.id}
                className={`bg-white rounded-3xl p-4 shadow-sm border transition-all animate-fadeIn ${
                  c.is_primary ? 'border-rose-200 ring-1 ring-rose-100' : 'border-slate-100'
                }`}
              >
                <div className="flex items-start gap-3">
                  <div className="w-12 h-12 rounded-2xl bg-rose-50 flex items-center justify-center text-2xl shrink-0">
                    {c.emoji}
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2">
                      <p className="font-bold text-slate-800 text-sm truncate">{c.name}</p>
                      {c.is_primary && (
                        <span className="text-xs px-2 py-0.5 rounded-full bg-rose-100 text-rose-500 font-semibold flex items-center gap-1 shrink-0">
                          <Star className="w-3 h-3 fill-rose-400" /> Primary
                        </span>
                      )}
                    </div>
                    {c.relationship && <p className="text-xs text-slate-400 mt-0.5">{c.relationship}</p>}
                    <div className="flex flex-wrap gap-2 mt-2">
                      {c.phone && (
                        <a
                          href={`tel:${c.phone}`}
                          onClick={() => showToast(`Calling ${c.name}...`, 'info')}
                          className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-sky-50 text-sky-600 text-xs font-semibold hover:bg-sky-100 transition-colors"
                        >
                          <Phone className="w-3.5 h-3.5" /> Call
                        </a>
                      )}
                      {c.phone && (
                        <a
                          href={`sms:${c.phone}`}
                          onClick={() => showToast(`Opening message to ${c.name}...`, 'info')}
                          className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-teal-50 text-teal-600 text-xs font-semibold hover:bg-teal-100 transition-colors"
                        >
                          <MessageSquare className="w-3.5 h-3.5" /> Message
                        </a>
                      )}
                      {c.email && (
                        <a
                          href={`mailto:${c.email}`}
                          onClick={() => showToast(`Opening email for ${c.name}...`, 'info')}
                          className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-violet-50 text-violet-600 text-xs font-semibold hover:bg-violet-100 transition-colors"
                        >
                          <Mail className="w-3.5 h-3.5" /> Email
                        </a>
                      )}
                      <button
                        onClick={() => shareLocation(c)}
                        className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-amber-50 text-amber-600 text-xs font-semibold hover:bg-amber-100 transition-colors"
                      >
                        <MapPin className="w-3.5 h-3.5" /> Share Location
                      </button>
                    </div>
                  </div>
                  <div className="flex flex-col gap-1 shrink-0">
                    <button onClick={() => editContact(c)} className="p-1.5 rounded-lg hover:bg-slate-100 text-slate-300 hover:text-slate-500">
                      <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M11 5H6a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2v-5m-1.414-9.414a2 2 0 112.828 2.828L11.828 15H9v-2.828l8.586-8.586z" /></svg>
                    </button>
                    {!c.is_primary && (
                      <button onClick={() => setPrimary(c.id)} className="p-1.5 rounded-lg hover:bg-amber-50 text-slate-300 hover:text-amber-400" title="Set as primary">
                        <Star className="w-4 h-4" />
                      </button>
                    )}
                    <button onClick={() => deleteContact(c.id)} className="p-1.5 rounded-lg hover:bg-rose-50 text-slate-300 hover:text-rose-400">
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}

        <div className="mt-6 bg-amber-50 rounded-3xl p-5 border border-amber-100">
          <div className="flex items-start gap-3">
            <AlertCircle className="w-5 h-5 text-amber-500 shrink-0 mt-0.5" />
            <div>
              <p className="text-xs font-semibold text-amber-700">Need immediate help?</p>
              <p className="text-xs text-slate-500 mt-1">
                If you're in crisis, please call a crisis helpline: <strong>988</strong> (US Suicide & Crisis Lifeline) or your local emergency number. You are not alone.
              </p>
            </div>
          </div>
        </div>

        {showLocationModal && shareLocationFor && (
          <div className="fixed inset-0 bg-black/40 flex items-center justify-center z-50 p-6 animate-fadeIn" onClick={() => setShowLocationModal(false)}>
            <div className="bg-white rounded-3xl p-6 max-w-sm w-full shadow-2xl animate-scaleIn" onClick={(e) => e.stopPropagation()}>
              <div className="flex items-center justify-between mb-4">
                <h3 className="font-bold text-slate-800 text-sm">Share Location with {shareLocationFor.name}</h3>
                <button onClick={() => setShowLocationModal(false)} className="p-1.5 rounded-lg hover:bg-slate-100 text-slate-400">
                  <X className="w-5 h-5" />
                </button>
              </div>

              {locationStatus === 'loading' && (
                <div className="flex flex-col items-center py-8">
                  <div className="w-8 h-8 border-2 border-amber-500 border-t-transparent rounded-full animate-spin mb-3" />
                  <p className="text-sm text-slate-400">Getting your location...</p>
                </div>
              )}

              {locationStatus === 'error' && (
                <div className="text-center py-6">
                  <div className="text-4xl mb-3">📍</div>
                  <p className="text-sm text-slate-500">Could not get your location. Please allow location access in your browser settings.</p>
                  <button onClick={() => shareLocation(shareLocationFor)} className="mt-4 px-4 py-2 rounded-xl bg-amber-500 text-white text-sm font-semibold hover:bg-amber-600">
                    Try Again
                  </button>
                </div>
              )}

              {locationStatus === 'success' && locationLink && (
                <div>
                  <div className="bg-amber-50 rounded-2xl p-4 mb-4">
                    <div className="flex items-center gap-2 mb-2">
                      <MapPin className="w-4 h-4 text-amber-500" />
                      <p className="text-xs font-semibold text-slate-500">Your location is ready</p>
                    </div>
                    <a href={locationLink} target="_blank" rel="noopener noreferrer" className="text-xs text-sky-500 hover:underline break-all">
                      {locationLink}
                    </a>
                  </div>
                  <div className="space-y-2">
                    <button onClick={copyLocationLink} className="w-full py-3 rounded-2xl bg-slate-100 text-slate-600 font-semibold text-sm hover:bg-slate-200 flex items-center justify-center gap-2">
                      Copy Link
                    </button>
                    {shareLocationFor.phone && (
                      <button onClick={sendLocationViaSms} className="w-full py-3 rounded-2xl bg-teal-500 text-white font-semibold text-sm hover:bg-teal-600 flex items-center justify-center gap-2">
                        <MessageSquare className="w-4 h-4" /> Send via SMS
                      </button>
                    )}
                    {shareLocationFor.email && (
                      <button onClick={sendLocationViaEmail} className="w-full py-3 rounded-2xl bg-violet-500 text-white font-semibold text-sm hover:bg-violet-600 flex items-center justify-center gap-2">
                        <Mail className="w-4 h-4" /> Send via Email
                      </button>
                    )}
                  </div>
                </div>
              )}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
