import React, { useState, useEffect } from 'react';
import axios from 'axios';
import { X, Plus, ShieldOff, ShieldCheck, Trash2, Save } from 'lucide-react';

interface Policy {
  id: string;
  allowed_cidr: string;
  allowed_device_hash: string;
}

interface FileEntry {
  id: string;
  file_name: string;
  is_revoked: boolean;
}

interface AccessControlProps {
  file: FileEntry;
  onClose: () => void;
  onUpdate: () => void;
  apiBase: string;
}

const AccessControlModal: React.FC<AccessControlProps> = ({ file, onClose, onUpdate, apiBase }) => {
  const [policies, setPolicies] = useState<Policy[]>([]);
  const [newCidr, setNewCidr] = useState('');
  const [newDevice, setNewDevice] = useState('');
  const [isSaving, setIsSaving] = useState(false);

  useEffect(() => {
    fetchPolicies();
  }, [file.id]);

  const fetchPolicies = async () => {
    try {
      const res = await axios.get(`${apiBase}/files/${file.id}/policies`);
      setPolicies(res.data);
    } catch (err) {
      console.error("Error fetching policies", err);
    }
  };

  const addPolicy = async () => {
    if (!newCidr && !newDevice) return;
    setIsSaving(true);
    try {
      await axios.post(`${apiBase}/files/${file.id}/policies`, { 
        allowed_cidr: newCidr, 
        allowed_device_hash: newDevice 
      });
      setNewCidr('');
      setNewDevice('');
      fetchPolicies();
    } catch (err) {
      console.error("Error adding policy", err);
    } finally {
      setIsSaving(false);
    }
  };

  const removePolicy = async (policyId: string) => {
    try {
      await axios.delete(`${apiBase}/policies/${policyId}`);
      fetchPolicies();
    } catch (err) {
      console.error("Error removing policy", err);
    }
  };

  const toggleRevocation = async () => {
    try {
      await axios.patch(`${apiBase}/files/${file.id}/revocation`, { 
        is_revoked: !file.is_revoked 
      });
      onUpdate();
    } catch (err) {
      console.error("Error updating revocation status", err);
    }
  };

  return (
    <div className="modal-overlay" onClick={onClose}>
      <div className="modal-content" onClick={e => e.stopPropagation()} style={{ maxWidth: '600px' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '20px' }}>
          <h3>Access Control: {file.file_name}</h3>
          <button className="btn btn-ghost" onClick={onClose}><X size={20} /></button>
        </div>

        <div className="card" style={{ marginBottom: '20px', border: file.is_revoked ? '1px solid var(--danger)' : '1px solid var(--success)' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <div>
              <h4 style={{ color: file.is_revoked ? 'var(--danger)' : 'var(--success)' }}>
                {file.is_revoked ? 'Access Revoked' : 'Access Active'}
              </h4>
              <p style={{ fontSize: '12px', color: 'var(--text-muted)' }}>
                {file.is_revoked ? 'All access to this file is currently blocked.' : 'Access is allowed based on policies below.'}
              </p>
            </div>
            <button 
              className={`btn ${file.is_revoked ? 'btn-primary' : ''}`}
              style={{ backgroundColor: file.is_revoked ? 'var(--success)' : 'var(--danger)', color: 'white' }}
              onClick={toggleRevocation}
            >
              {file.is_revoked ? <ShieldCheck size={18} /> : <ShieldOff size={18} />}
              {file.is_revoked ? 'Restore Access' : 'Revoke All'}
            </button>
          </div>
        </div>

        <div style={{ marginBottom: '20px' }}>
          <h4 style={{ marginBottom: '12px' }}>Network & Device Rules</h4>
          <div style={{ display: 'flex', gap: '8px', marginBottom: '12px' }}>
            <input 
              placeholder="CIDR (e.g. 192.168.1.0/24)" 
              value={newCidr}
              onChange={e => setNewCidr(e.target.value)}
              style={{ flex: 1 }}
            />
            <input 
              placeholder="Device Hash" 
              value={newDevice}
              onChange={e => setNewDevice(e.target.value)}
              style={{ flex: 1 }}
            />
            <button className="btn btn-primary" onClick={addPolicy} disabled={isSaving}>
              {isSaving ? '...' : <Plus size={18} />}
            </button>
          </div>

          <div style={{ display: 'flex', flexWrap: 'wrap', gap: '8px' }}>
            {policies.map(p => (
              <div key={p.id} className="card" style={{ padding: '8px 12px', display: 'flex', alignItems: 'center', gap: '10px', fontSize: '13px' }}>
                <span>{p.allowed_cidr || 'Any IP'} | {p.allowed_device_hash || 'Any Device'}</span>
                <Trash2 
                  size={14} 
                  color="var(--danger)" 
                  style={{ cursor: 'pointer' }} 
                  onClick={() => removePolicy(p.id)}
                />
              </div>
            ))}
            {policies.length === 0 && <p style={{ fontSize: '13px', color: 'var(--text-muted)' }}>No specific rules defined.</p>}
          </div>
        </div>

        <div style={{ display: 'flex', justifyContent: 'flex-end' }}>
          <button className="btn btn-primary" onClick={onClose}>
            <Save size={18} />
            Save Changes
          </button>
        </div>
      </div>
    </div>
  );
};

export default AccessControlModal;
