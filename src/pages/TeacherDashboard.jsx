import React, { useEffect, useState } from 'react';
import toast from 'react-hot-toast';
import { useAuth } from '../context/AuthContext';
import Spinner from '../components/Spinner';

export default function TeacherDashboard() {
  const { user, logout } = useAuth();
  const token = user?.token;
  const [assignments, setAssignments] = useState([]);
  const [form, setForm] = useState({ title: '', description: '', dueDate: '' });
  const [filter, setFilter] = useState('');
  const [loading, setLoading] = useState(false);

  useEffect(() => { fetchList(); }, [filter]);

  async function fetchList() {
    setLoading(true);
    const q = filter ? '?status=' + filter : '';
    try {
      const res = await fetch('http://localhost:5000/api/assignments' + q, {
        headers: { Authorization: 'Bearer ' + token }
      });
      const data = await res.json();
      setAssignments(data);
    } catch (err) {
      toast.error('Failed to load assignments');
    } finally {
      setLoading(false);
    }
  }

  async function createAssignment(e) {
    e.preventDefault();
    setLoading(true);
    try {
      const res = await fetch('http://localhost:5000/api/assignments', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: 'Bearer ' + token },
        body: JSON.stringify(form)
      });
      if (res.ok) {
        toast.success('Assignment created (Draft)');
        setForm({ title: '', description: '', dueDate: '' });
        fetchList();
      } else toast.error('Failed to create');
    } catch {
      toast.error('Error creating assignment');
    } finally {
      setLoading(false);
    }
  }

  async function changeStatus(id, status) {
    setLoading(true);
    try {
      await fetch(`http://localhost:5000/api/assignments/${id}/status`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: 'Bearer ' + token },
        body: JSON.stringify({ status })
      });
      toast.success(`Status changed to ${status}`);
      fetchList();
    } catch {
      toast.error('Failed to update status');
    } finally {
      setLoading(false);
    }
  }

  async function deleteAssign(id) {
    setLoading(true);
    try {
      await fetch(`http://localhost:5000/api/assignments/${id}`, {
        method: 'DELETE',
        headers: { Authorization: 'Bearer ' + token }
      });
      toast.success('Assignment deleted');
      fetchList();
    } catch {
      toast.error('Delete failed');
    } finally {
      setLoading(false);
    }
  }

  async function viewSubs(id) {
    setLoading(true);
    try {
      const res = await fetch(`http://localhost:5000/api/assignments/${id}/submissions`, {
        headers: { Authorization: 'Bearer ' + token }
      });
      const data = await res.json();
      if (data.length === 0) {
        toast('No submissions yet');
      } else {
        const list = data
          .map(
            s =>
              `${s.student.name}: ${s.answer} (${new Date(
                s.submittedAt
              ).toLocaleString()})`
          )
          .join('\\n\\n');
        alert(list);
      }
    } catch {
      toast.error('Failed to load submissions');
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="min-h-screen bg-gray-50">
      {loading && <Spinner />}
      <header className="flex justify-between items-center bg-white shadow px-6 py-4">
        <h1 className="text-2xl font-semibold text-gray-800">Teacher Dashboard</h1>
        <div className="flex items-center gap-3">
          <span className="text-gray-700">{user?.name}</span>
          <button
            onClick={logout}
            className="bg-gray-200 hover:bg-gray-300 px-3 py-1 rounded text-sm"
          >
            Logout
          </button>
        </div>
      </header>

      <main className="p-6 max-w-4xl mx-auto">
        {/* Create Assignment */}
        <section className="bg-white shadow p-5 rounded mb-6">
          <h3 className="text-lg font-semibold mb-3 text-gray-800">Create Assignment</h3>
          <form onSubmit={createAssignment} className="space-y-3">
            <input
              className="w-full border p-2 rounded"
              placeholder="Title"
              value={form.title}
              onChange={e => setForm({ ...form, title: e.target.value })}
              required
            />
            <textarea
              className="w-full border p-2 rounded"
              placeholder="Description"
              value={form.description}
              onChange={e => setForm({ ...form, description: e.target.value })}
            />
            <input
              type="date"
              className="border p-2 rounded"
              value={form.dueDate}
              onChange={e => setForm({ ...form, dueDate: e.target.value })}
            />
            <button
              type="submit"
              className="bg-blue-600 text-white px-4 py-2 rounded hover:bg-blue-700"
            >
              Create (Draft)
            </button>
          </form>
        </section>

        {/* Assignment List */}
        <section className="bg-white shadow p-5 rounded">
          <h3 className="text-lg font-semibold mb-3 text-gray-800">Your Assignments</h3>
          <div className="flex gap-2 mb-4">
            {['All', 'Draft', 'Published', 'Completed'].map(f => (
              <button
                key={f}
                onClick={() => setFilter(f === 'All' ? '' : f)}
                className={`px-3 py-1 rounded border ${
                  filter === f || (f === 'All' && filter === '')
                    ? 'bg-blue-500 text-white'
                    : 'bg-gray-100 hover:bg-gray-200'
                }`}
              >
                {f}
              </button>
            ))}
          </div>

          {assignments.length === 0 ? (
            <p className="text-gray-500 text-sm">No assignments found</p>
          ) : (
            <ul className="space-y-3">
              {assignments.map(a => (
                <li key={a._id} className="border rounded p-3 flex justify-between items-start hover:shadow-sm transition">
                  <div>
                    <strong className="block text-gray-800">{a.title}</strong>
                    <span className="text-sm text-gray-500">({a.status})</span>
                    <p className="text-gray-600 text-sm mt-1">{a.description}</p>
                    <p className="text-gray-400 text-xs">
                      Due: {a.dueDate ? new Date(a.dueDate).toLocaleDateString() : '—'}
                    </p>
                  </div>
                  <div className="flex flex-col gap-1">
                    {a.status === 'Draft' && (
                      <button
                        onClick={() => changeStatus(a._id, 'Published')}
                        className="text-sm bg-green-500 hover:bg-green-600 text-white px-3 py-1 rounded"
                      >
                        Publish
                      </button>
                    )}
                    {a.status === 'Published' && (
                      <button
                        onClick={() => changeStatus(a._id, 'Completed')}
                        className="text-sm bg-blue-500 hover:bg-blue-600 text-white px-3 py-1 rounded"
                      >
                        Mark Completed
                      </button>
                    )}
                    {a.status === 'Draft' && (
                      <button
                        onClick={() => deleteAssign(a._id)}
                        className="text-sm bg-red-500 hover:bg-red-600 text-white px-3 py-1 rounded"
                      >
                        Delete
                      </button>
                    )}
                    <button
                      onClick={() => viewSubs(a._id)}
                      className="text-sm bg-gray-200 hover:bg-gray-300 text-gray-700 px-3 py-1 rounded"
                    >
                      View Submissions
                    </button>
                  </div>
                </li>
              ))}
            </ul>
          )}
        </section>
      </main>
    </div>
  );
}
