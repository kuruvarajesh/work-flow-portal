import React, { useEffect, useState } from 'react';
import toast from 'react-hot-toast';
import Spinner from '../components/Spinner';
import { useAuth } from '../context/AuthContext';

export default function StudentDashboard() {
  const { user, logout } = useAuth();
  const [assignments, setAssignments] = useState([]);
  const [loading, setLoading] = useState(false);
  const [answers, setAnswers] = useState({});
  const [submittedMap, setSubmittedMap] = useState({});

  const fetchAssignments = async () => {
    setLoading(true);
    try {
      const res = await fetch('http://localhost:5000/api/assignments', {
        headers: { Authorization: `Bearer ${user.token}` },
      });
      const data = await res.json();
      setAssignments(data);

      // Check which assignments are already submitted
      for (const a of data) {
        const subRes = await fetch(
          `http://localhost:5000/api/submissions/mine/${a._id}`,
          { headers: { Authorization: `Bearer ${user.token}` } }
        );
        const subData = await subRes.json();
        if (subData && subData._id) {
          setSubmittedMap((prev) => ({ ...prev, [a._id]: true }));
        }
      }
    } catch (err) {
      toast.error('Failed to load assignments');
    } finally {
      setLoading(false);
    }
  };

  const submitAnswer = async (id) => {
    const answer = answers[id] || '';
    if (!answer.trim()) return toast.error('Enter answer');
    setLoading(true);
    try {
      const res = await fetch('http://localhost:5000/api/submissions', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${user.token}`,
        },
        body: JSON.stringify({ assignmentId: id, answer }),
      });
      const data = await res.json();
      if (res.ok) {
        toast.success('Submitted successfully');
        setSubmittedMap((prev) => ({ ...prev, [id]: true }));
      } else {
        toast.error(data.message || 'Failed to submit');
      }
    } catch {
      toast.error('Error submitting');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchAssignments();
  }, []);

  return (
    <div className="min-h-screen bg-gray-50 p-6">
      {loading && <Spinner />}

      <header className="flex justify-between items-center bg-white shadow p-4 rounded mb-6">
        <h2 className="text-2xl font-semibold text-gray-800">
          Welcome, {user.name}
        </h2>
        <button
          onClick={logout}
          className="bg-gray-200 hover:bg-gray-300 px-4 py-1 rounded text-sm"
        >
          Logout
        </button>
      </header>

      {assignments.length === 0 ? (
        <p className="text-gray-500 text-center">No assignments found</p>
      ) : (
        <div className="space-y-4 max-w-3xl mx-auto">
          {assignments.map((a) => (
            <div
              key={a._id}
              className="bg-white p-5 shadow rounded border hover:shadow-md transition"
            >
              <h3 className="text-lg font-semibold text-gray-800">
                {a.title}
              </h3>
              <p className="text-sm text-gray-600 mb-2">{a.description}</p>
              <p className="text-xs text-gray-400 mb-3">
                Due: {a.dueDate ? new Date(a.dueDate).toLocaleDateString() : '—'}
              </p>

              {submittedMap[a._id] ? (
                <p className="text-green-600 font-medium">✅ Already Submitted</p>
              ) : (
                <>
                  <textarea
                    className="border p-2 w-full rounded text-sm focus:ring-2 focus:ring-blue-400 focus:outline-none"
                    rows="2"
                    value={answers[a._id] || ''}
                    onChange={(e) =>
                      setAnswers({ ...answers, [a._id]: e.target.value })
                    }
                    placeholder="Write your answer here..."
                  ></textarea>
                  <button
                    onClick={() => submitAnswer(a._id)}
                    className="bg-blue-600 hover:bg-blue-700 text-white text-sm px-4 py-2 rounded mt-3"
                  >
                    Submit
                  </button>
                </>
              )}
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
