import React, { useState, useEffect } from 'react';
import { UserCheck, UserPlus, ShieldCheck, ShieldAlert, Trash2, CheckCircle2, AlertTriangle, Loader2 } from 'lucide-react';
import AudioUploader from '../components/AudioUploader';
import { AudioMetadata } from '../types/audio';

interface VoiceProfile {
  speaker_id: string;
  name: string;
  role: string;
  sample_rate: number;
  enrolled_at: string;
}

interface SpeakerVerifyResponse {
  status: string;
  speaker_id: string;
  speaker_name: string;
  speaker_role?: string;
  similarity_score: number;
  match_status: 'MATCH' | 'MISMATCH' | 'UNKNOWN_SPEAKER';
  is_match: boolean;
  confidence: number;
}

interface SpeakerVerificationPageProps {
  isDemoMode: boolean;
}

export default function SpeakerVerificationPage({ isDemoMode }: SpeakerVerificationPageProps) {
  const [profiles, setProfiles] = useState<VoiceProfile[]>([]);
  const [name, setName] = useState<string>('');
  const [role, setRole] = useState<string>('Executive Officer');
  const [enrollAudio, setEnrollAudio] = useState<AudioMetadata | null>(null);
  const [testAudio, setTestAudio] = useState<AudioMetadata | null>(null);
  const [selectedProfileId, setSelectedProfileId] = useState<string>('');
  const [verifying, setVerifying] = useState<boolean>(false);
  const [enrolling, setEnrolling] = useState<boolean>(false);
  const [verifyResult, setVerifyResult] = useState<SpeakerVerifyResponse | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    fetchProfiles();
  }, []);

  const fetchProfiles = async () => {
    try {
      const res = await fetch('/api/v1/speaker/profiles');
      if (res.ok) {
        const data = await res.json();
        setProfiles(data);
        if (data.length > 0 && !selectedProfileId) {
          setSelectedProfileId(data[0].speaker_id);
        }
      }
    } catch (err) {
      console.error('Failed to fetch profiles:', err);
    }
  };

  const handleEnroll = async () => {
    if (!name.trim()) {
      setError('Please provide a speaker name.');
      return;
    }
    if (!enrollAudio) {
      setError('Please upload a reference audio sample first.');
      return;
    }

    try {
      setEnrolling(true);
      setError(null);

      if (enrollAudio.id.startsWith('demo-')) {
        const demoProf: VoiceProfile = {
          speaker_id: `spk-${Date.now().toString().slice(-4)}`,
          name: name,
          role: role,
          sample_rate: 16000,
          enrolled_at: new Date().toISOString()
        };
        setProfiles([demoProf, ...profiles]);
        setSelectedProfileId(demoProf.speaker_id);
        setName('');
        setEnrollAudio(null);
        return;
      }

      const res = await fetch('/api/v1/speaker/enroll', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name,
          role,
          audio_id: enrollAudio.id
        })
      });

      if (!res.ok) {
        throw new Error('Failed to enroll voice profile.');
      }

      const newProf: VoiceProfile = await res.json();
      setProfiles([newProf, ...profiles]);
      setSelectedProfileId(newProf.speaker_id);
      setName('');
      setEnrollAudio(null);
    } catch (err: any) {
      setError(err.message || 'Error during profile enrollment.');
    } finally {
      setEnrolling(false);
    }
  };

  const handleDeleteProfile = async (id: string) => {
    try {
      await fetch(`/api/v1/speaker/profiles/${id}`, { method: 'DELETE' });
      setProfiles(profiles.filter((p) => p.speaker_id !== id));
      if (selectedProfileId === id) {
        setSelectedProfileId('');
      }
    } catch (err) {
      console.error('Delete profile failed:', err);
    }
  };

  const handleVerify = async () => {
    if (!testAudio) {
      setError('Please upload an audio sample to verify.');
      return;
    }
    if (!selectedProfileId) {
      setError('Please select a reference voice profile for comparison.');
      return;
    }

    try {
      setVerifying(true);
      setError(null);

      if (testAudio.id.startsWith('demo-')) {
        const selectedProf = profiles.find((p) => p.speaker_id === selectedProfileId);
        const isMaleSample = testAudio.original_filename.includes('male');
        const similarity = isMaleSample ? 0.912 : 0.245;
        const isMatch = similarity >= 0.72;

        setVerifyResult({
          status: 'SUCCESS',
          speaker_id: selectedProfileId,
          speaker_name: selectedProf?.name || 'Reference Speaker',
          speaker_role: selectedProf?.role,
          similarity_score: similarity,
          match_status: isMatch ? 'MATCH' : 'MISMATCH',
          is_match: isMatch,
          confidence: 0.94
        });
        return;
      }

      const res = await fetch('/api/v1/speaker/verify', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          audio_id: testAudio.id,
          reference_speaker_id: selectedProfileId
        })
      });

      if (!res.ok) {
        throw new Error('Speaker verification execution failed.');
      }

      const data: SpeakerVerifyResponse = await res.json();
      setVerifyResult(data);
    } catch (err: any) {
      setError(err.message || 'Error during speaker verification.');
    } finally {
      setVerifying(false);
    }
  };

  return (
    <div className="max-w-6xl mx-auto space-y-6">
      {/* Title Header */}
      <div className="neu-card p-6 flex items-center justify-between">
        <div>
          <h2 className="text-xl font-extrabold text-slate-100 flex items-center space-x-2">
            <UserCheck className="w-6 h-6 text-accent-purple" />
            <span>Speaker Verification & Identity Matching</span>
          </h2>
          <p className="text-xs text-slate-400 mt-1">
            192-Dimensional ECAPA-TDNN Embedding Vector Extraction & L2 Cosine Similarity Comparison
          </p>
        </div>
        <div className="px-3 py-1 rounded-xl bg-accent-purple/10 border border-accent-purple/30 text-accent-purple text-xs font-mono font-bold">
          PHASE 5 ACTIVE
        </div>
      </div>

      {error && (
        <div className="p-4 rounded-xl bg-rose-500/10 border border-rose-500/30 text-rose-300 text-xs flex items-center space-x-2">
          <AlertTriangle className="w-5 h-5 text-rose-400" />
          <span>{error}</span>
        </div>
      )}

      {/* Main Grid: Enrollment & Directory */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {/* Profile Enrollment Card */}
        <div className="neu-card p-6 space-y-4">
          <div className="flex items-center space-x-2 border-b border-neumorphism-border pb-3">
            <UserPlus className="w-5 h-5 text-accent-blue" />
            <h3 className="text-base font-bold text-slate-100">Enroll Reference Voice Profile</h3>
          </div>

          <div className="space-y-3">
            <div>
              <label className="text-xs font-semibold text-slate-400 uppercase tracking-wider block mb-1">Speaker Name</label>
              <input
                type="text"
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="e.g. Dr. Sarah Chen"
                className="w-full neu-input px-4 py-2.5 rounded-xl text-sm"
              />
            </div>

            <div>
              <label className="text-xs font-semibold text-slate-400 uppercase tracking-wider block mb-1">Role / Security Title</label>
              <input
                type="text"
                value={role}
                onChange={(e) => setRole(e.target.value)}
                placeholder="e.g. Chief Executive Officer"
                className="w-full neu-input px-4 py-2.5 rounded-xl text-sm"
              />
            </div>

            <div>
              <label className="text-xs font-semibold text-slate-400 uppercase tracking-wider block mb-1">Reference Audio Sample</label>
              <AudioUploader onUploadSuccess={(meta) => setEnrollAudio(meta)} isDemoMode={isDemoMode} />
            </div>

            {enrollAudio && (
              <div className="p-3 rounded-xl bg-emerald-500/10 border border-emerald-500/30 text-emerald-300 text-xs font-mono flex items-center justify-between">
                <span>Sample Attached: {enrollAudio.original_filename}</span>
                <CheckCircle2 className="w-4 h-4 text-emerald-400" />
              </div>
            )}

            <button
              onClick={handleEnroll}
              disabled={enrolling}
              className="w-full neu-button py-3 rounded-xl bg-accent-blue/10 border-accent-blue/30 text-accent-blue font-bold text-xs flex items-center justify-center space-x-2 hover:bg-accent-blue/20"
            >
              {enrolling ? <Loader2 className="w-4 h-4 animate-spin" /> : <UserPlus className="w-4 h-4" />}
              <span>ENROLL VOICE PROFILE</span>
            </button>
          </div>
        </div>

        {/* Enrolled Profiles Directory */}
        <div className="neu-card p-6 space-y-4">
          <div className="flex items-center justify-between border-b border-neumorphism-border pb-3">
            <h3 className="text-base font-bold text-slate-100">Enrolled Voice Profiles</h3>
            <span className="text-xs font-mono text-slate-400">{profiles.length} Active</span>
          </div>

          <div className="space-y-3 max-h-[380px] overflow-y-auto pr-1">
            {profiles.length === 0 ? (
              <div className="p-6 text-center text-xs text-slate-400 font-mono border border-dashed border-neumorphism-border rounded-xl">
                No speaker profiles enrolled yet. Upload a sample on the left to create one.
              </div>
            ) : (
              profiles.map((p) => (
                <div
                  key={p.speaker_id}
                  onClick={() => setSelectedProfileId(p.speaker_id)}
                  className={`p-4 rounded-xl border cursor-pointer transition-all duration-200 flex items-center justify-between ${
                    selectedProfileId === p.speaker_id
                      ? 'bg-accent-purple/10 border-accent-purple/40 shadow-neu-raised'
                      : 'bg-bg-inset border-neumorphism-border hover:border-slate-500'
                  }`}
                >
                  <div>
                    <div className="font-bold text-sm text-slate-100">{p.name}</div>
                    <div className="text-xs text-slate-400 font-mono">{p.role}</div>
                    <div className="text-[10px] text-slate-500 font-mono mt-1">ID: {p.speaker_id}</div>
                  </div>

                  <button
                    onClick={(e) => {
                      e.stopPropagation();
                      handleDeleteProfile(p.speaker_id);
                    }}
                    className="p-2 rounded-lg text-slate-500 hover:text-rose-400 hover:bg-rose-500/10"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              ))
            )}
          </div>
        </div>
      </div>

      {/* Verification Workbench */}
      <div className="neu-card p-6 space-y-6">
        <div className="border-b border-neumorphism-border pb-3">
          <h3 className="text-lg font-bold text-slate-100">Speaker Identity Verification Workbench</h3>
          <p className="text-xs text-slate-400 mt-1">Compare incoming audio against selected reference speaker profile</p>
        </div>

        <div className="space-y-4">
          <div>
            <label className="text-xs font-semibold text-slate-400 uppercase tracking-wider block mb-1">Incoming Test Audio</label>
            <AudioUploader onUploadSuccess={(meta) => setTestAudio(meta)} isDemoMode={isDemoMode} />
          </div>

          <div className="flex items-center space-x-4">
            <button
              onClick={handleVerify}
              disabled={verifying}
              className="neu-button px-6 py-3 rounded-xl bg-accent-purple/10 border-accent-purple/30 text-accent-purple font-bold text-xs flex items-center space-x-2 hover:bg-accent-purple/20"
            >
              {verifying ? <Loader2 className="w-4 h-4 animate-spin" /> : <ShieldCheck className="w-4 h-4" />}
              <span>EXECUTE SPEAKER VERIFICATION</span>
            </button>
          </div>
        </div>

        {/* Verification Result Display */}
        {verifyResult && (
          <div className="neu-card p-6 space-y-4 border-2 border-accent-purple/30">
            <div className="flex items-center justify-between border-b border-neumorphism-border pb-3">
              <div className="flex items-center space-x-3">
                <div className={`p-2.5 rounded-xl border ${
                  verifyResult.is_match ? 'bg-emerald-500/10 border-emerald-500/30 text-emerald-400' : 'bg-rose-500/10 border-rose-500/30 text-rose-400'
                }`}>
                  {verifyResult.is_match ? <ShieldCheck className="w-6 h-6" /> : <ShieldAlert className="w-6 h-6" />}
                </div>
                <div>
                  <div className="text-xs font-mono text-slate-400 uppercase">Verification Status</div>
                  <div className="text-lg font-extrabold text-slate-100">{verifyResult.match_status}</div>
                </div>
              </div>

              <div className={`px-4 py-1.5 rounded-xl border text-xs font-mono font-bold uppercase ${
                verifyResult.is_match ? 'bg-emerald-500/10 border-emerald-500/30 text-emerald-400' : 'bg-rose-500/10 border-rose-500/30 text-rose-400'
              }`}>
                MATCH STATUS: {verifyResult.match_status}
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 text-center">
              <div className="neu-inset p-3">
                <div className="text-xs text-slate-400 uppercase">Reference Speaker</div>
                <div className="text-sm font-bold text-slate-100 mt-1">{verifyResult.speaker_name}</div>
              </div>

              <div className="neu-inset p-3">
                <div className="text-xs text-slate-400 uppercase">Cosine Similarity</div>
                <div className="text-lg font-bold font-mono text-slate-100 mt-1">{(verifyResult.similarity_score * 100).toFixed(1)}%</div>
              </div>

              <div className="neu-inset p-3">
                <div className="text-xs text-slate-400 uppercase">Threshold Required</div>
                <div className="text-sm font-bold font-mono text-emerald-400 mt-1">72.0% (0.72)</div>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
