import React, { useState, useEffect } from 'react';
import { Modal } from '../ui/Modal';
import { Input } from '../ui/Input';
import { Select } from '../ui/Select';
import { Button } from '../ui/Button';
import { InterviewCreate, InterviewRead, InterviewResult } from '../../types/interview';
import { ApplicationRead } from '../../types/application';
import { applicationsApi } from '../../api/applications';

interface InterviewFormModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSubmit: (data: InterviewCreate) => Promise<void>;
  initialData?: InterviewRead | null;
  defaultApplicationId?: number | null;
  isLoading?: boolean;
}

const resultOptions = [
  { value: 'Scheduled', label: 'Scheduled' },
  { value: 'Completed', label: 'Completed' },
  { value: 'Cancelled', label: 'Cancelled' },
];

export const InterviewFormModal: React.FC<InterviewFormModalProps> = ({
  isOpen,
  onClose,
  onSubmit,
  initialData,
  defaultApplicationId,
  isLoading = false,
}) => {
  const [applications, setApplications] = useState<ApplicationRead[]>([]);
  const [applicationId, setApplicationId] = useState<string>('');
  const [round, setRound] = useState<string>('');
  const [date, setDate] = useState<string>('');
  const [time, setTime] = useState<string>('');
  const [interviewer, setInterviewer] = useState<string>('');
  const [notes, setNotes] = useState<string>('');
  const [result, setResult] = useState<InterviewResult>('Scheduled');
  const [errors, setErrors] = useState<Record<string, string>>({});

  useEffect(() => {
    if (isOpen) {
      // Fetch user applications for the dropdown selector
      applicationsApi.getApplications({ limit: 100 }).then((res) => {
        setApplications(res.items);
      });

      if (initialData) {
        setApplicationId(initialData.application_id.toString());
        setRound(initialData.round);
        setDate(initialData.date);
        // Format time if contains seconds
        setTime(initialData.time ? initialData.time.substring(0, 5) : '');
        setInterviewer(initialData.interviewer || '');
        setNotes(initialData.notes || '');
        setResult(initialData.result);
      } else {
        setApplicationId(defaultApplicationId ? defaultApplicationId.toString() : '');
        setRound('');
        setDate(new Date().toISOString().split('T')[0]);
        setTime('10:00');
        setInterviewer('');
        setNotes('');
        setResult('Scheduled');
      }
      setErrors({});
    }
  }, [isOpen, initialData, defaultApplicationId]);

  const validate = (): boolean => {
    const errs: Record<string, string> = {};

    if (!applicationId) {
      errs.applicationId = 'Please select an application';
    }

    if (!round.trim() || round.trim().length < 2) {
      errs.round = 'Round must be at least 2 characters (e.g. Technical Round 1)';
    }

    if (!date) {
      errs.date = 'Date is required';
    }

    if (!time) {
      errs.time = 'Time is required';
    }

    if (!interviewer.trim()) {
      errs.interviewer = 'Interviewer name or panel is required';
    }

    setErrors(errs);
    return Object.keys(errs).length === 0;
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!validate()) return;

    // Ensure time format HH:MM:SS
    const formattedTime = time.length === 5 ? `${time}:00` : time;

    await onSubmit({
      application_id: parseInt(applicationId, 10),
      round: round.trim(),
      date,
      time: formattedTime,
      interviewer: interviewer.trim(),
      notes: notes.trim(),
      result,
    });
  };

  const appOptions = applications.map((a) => ({
    value: a.id.toString(),
    label: `${a.company} - ${a.role}`,
  }));

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title={initialData ? 'Edit Interview' : 'Schedule Interview'}
      maxWidth="560px"
    >
      <form onSubmit={handleSubmit} className="auth-form" style={{ gap: '1rem' }}>
        <Select
          label="Target Job Application"
          placeholder="Select an application..."
          options={appOptions}
          value={applicationId}
          onChange={(e) => setApplicationId(e.target.value)}
          error={errors.applicationId}
          disabled={!!initialData} // Application cannot be changed on edit
        />

        <Input
          label="Interview Round"
          placeholder="e.g. Recruiter Screen, Technical Screen, System Design"
          value={round}
          onChange={(e) => setRound(e.target.value)}
          error={errors.round}
          required
        />

        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem' }}>
          <Input
            label="Date"
            type="date"
            value={date}
            onChange={(e) => setDate(e.target.value)}
            error={errors.date}
            required
          />

          <Input
            label="Time"
            type="time"
            value={time}
            onChange={(e) => setTime(e.target.value)}
            error={errors.time}
            required
          />
        </div>

        <Input
          label="Interviewer / Panel"
          placeholder="e.g. John Doe (Engineering Manager)"
          value={interviewer}
          onChange={(e) => setInterviewer(e.target.value)}
          error={errors.interviewer}
          required
        />

        <div className="form-group">
          <label className="form-label">Notes & Prep Details</label>
          <textarea
            className="form-input"
            style={{ height: '80px', paddingTop: '8px' }}
            placeholder="Key topics to revise, meeting link, questions to ask..."
            value={notes}
            onChange={(e) => setNotes(e.target.value)}
          />
        </div>

        <Select
          label="Result / Status"
          options={resultOptions}
          value={result}
          onChange={(e) => setResult(e.target.value as InterviewResult)}
        />

        <div className="modal-actions">
          <Button variant="secondary" type="button" onClick={onClose} disabled={isLoading}>
            Cancel
          </Button>
          <Button variant="primary" type="submit" isLoading={isLoading}>
            {initialData ? 'Save Changes' : 'Schedule Interview'}
          </Button>
        </div>
      </form>
    </Modal>
  );
};
