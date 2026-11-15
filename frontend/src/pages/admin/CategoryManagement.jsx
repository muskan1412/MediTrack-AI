import React, { useState, useEffect } from 'react';
import {
  Tags,
  Plus,
  Edit2,
  Trash2,
  Thermometer,
  Pill,
  RefreshCw,
} from 'lucide-react';
import api from '../../api/axios';
import Modal from '../../components/common/Modal';
import ConfirmModal from '../../components/common/ConfirmModal';
import EmptyState from '../../components/common/EmptyState';
import { CardSkeleton } from '../../components/common/LoadingSkeleton';
import { useToast } from '../../context/ToastContext';

export default function CategoryManagement() {
  const toast = useToast();
  const [categories, setCategories] = useState([]);
  const [loading, setLoading] = useState(true);

  const [isModalOpen, setIsModalOpen] = useState(false);
  const [isEditing, setIsEditing] = useState(false);
  const [selectedId, setSelectedId] = useState(null);

  // Confirm delete modal state
  const [deleteConfirm, setDeleteConfirm] = useState({
    isOpen: false,
    category: null,
    loading: false,
  });

  const [formData, setFormData] = useState({
    name: '',
    description: '',
    storageTemp: '15°C - 25°C Room Temperature',
  });

  const [formError, setFormError] = useState('');
  const [formLoading, setFormLoading] = useState(false);

  useEffect(() => {
    fetchCategories();
  }, []);

  const fetchCategories = async () => {
    try {
      setLoading(true);
      const res = await api.get('/admin/categories');
      if (res.data.success) {
        setCategories(res.data.categories);
      }
    } catch (err) {
      console.error(err);
      toast.error('Failed to load drug categories');
    } finally {
      setLoading(false);
    }
  };

  const handleOpenAdd = () => {
    setIsEditing(false);
    setSelectedId(null);
    setFormData({
      name: '',
      description: '',
      storageTemp: '15°C - 25°C Room Temperature',
    });
    setFormError('');
    setIsModalOpen(true);
  };

  const handleOpenEdit = (c) => {
    setIsEditing(true);
    setSelectedId(c.id);
    setFormData({
      name: c.name,
      description: c.description || '',
      storageTemp: c.storageTemp || '15°C - 25°C Room Temperature',
    });
    setFormError('');
    setIsModalOpen(true);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setFormError('');
    setFormLoading(true);

    try {
      if (isEditing) {
        await api.put(`/admin/categories/${selectedId}`, formData);
        toast.success(`Category "${formData.name}" updated successfully`);
      } else {
        await api.post('/admin/categories', formData);
        toast.success(`Category "${formData.name}" registered successfully`);
      }
      setIsModalOpen(false);
      fetchCategories();
    } catch (err) {
      const msg = err.response?.data?.message || 'Operation failed';
      setFormError(msg);
      toast.error(msg);
    } finally {
      setFormLoading(false);
    }
  };

  const confirmDeleteCategory = async () => {
    if (!deleteConfirm.category) return;
    setDeleteConfirm((prev) => ({ ...prev, loading: true }));
    try {
      await api.delete(`/admin/categories/${deleteConfirm.category.id}`);
      toast.success(`Category "${deleteConfirm.category.name}" removed successfully`);
      setDeleteConfirm({ isOpen: false, category: null, loading: false });
      fetchCategories();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to delete category');
      setDeleteConfirm((prev) => ({ ...prev, loading: false }));
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        <div>
          <div className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-teal-50 border border-teal-200/60 text-teal-800 text-[10px] font-bold uppercase tracking-wider mb-1">
            <Tags className="w-3 h-3 text-teal-600" />
            <span>Formulary Classifications</span>
          </div>
          <h1 className="text-xl sm:text-2xl font-bold text-navy-950 tracking-tight">
            Therapeutic Drug Categories
          </h1>
          <p className="text-xs text-slate-500">
            Pharmacological classifications, storage temperature rules, and formulary grouping
          </p>
        </div>
        <div className="flex items-center gap-2">
          <button
            onClick={fetchCategories}
            className="p-2 rounded-xl border border-slate-200 bg-white text-slate-600 hover:bg-slate-50 transition-colors"
            title="Refresh Categories"
          >
            <RefreshCw className="w-4 h-4" />
          </button>
          <button
            onClick={handleOpenAdd}
            className="btn-primary"
          >
            <Plus className="w-4 h-4" />
            <span>New Category</span>
          </button>
        </div>
      </div>

      {loading ? (
        <CardSkeleton count={6} />
      ) : categories.length === 0 ? (
        <EmptyState
          icon={Tags}
          title="No Categories Configured"
          description="Create your first pharmacological category to organize medicines and storage requirements."
          actionLabel="Create Category"
          onAction={handleOpenAdd}
        />
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {categories.map((c) => (
            <div
              key={c.id}
              className="bg-white rounded-2xl border border-slate-200/90 shadow-sm p-6 space-y-4 hover:border-teal-300 hover:shadow-card transition-all flex flex-col justify-between"
            >
              <div className="space-y-3">
                <div className="flex items-start justify-between">
                  <div className="w-10 h-10 rounded-xl bg-teal-50 border border-teal-100 text-teal-700 flex items-center justify-center font-bold shadow-sm">
                    <Tags className="w-5 h-5" />
                  </div>
                  <div className="flex items-center gap-1">
                    <button
                      onClick={() => handleOpenEdit(c)}
                      className="p-1.5 rounded-lg text-slate-400 hover:text-navy-900 hover:bg-slate-100 transition-colors"
                      title="Edit Category"
                    >
                      <Edit2 className="w-4 h-4" />
                    </button>
                    <button
                      onClick={() =>
                        setDeleteConfirm({
                          isOpen: true,
                          category: c,
                          loading: false,
                        })
                      }
                      className="p-1.5 rounded-lg text-rose-400 hover:text-rose-600 hover:bg-rose-50 transition-colors"
                      title="Delete Category"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>

                <div>
                  <h3 className="font-bold text-slate-900 text-base">{c.name}</h3>
                  <p className="text-xs text-slate-500 mt-1 leading-relaxed">
                    {c.description || 'No description provided.'}
                  </p>
                </div>
              </div>

              <div className="pt-3 border-t border-slate-100 space-y-2">
                <div className="flex items-center gap-2 text-xs text-slate-600">
                  <Thermometer className="w-3.5 h-3.5 text-teal-600 shrink-0" />
                  <span className="font-medium">{c.storageTemp || 'Standard room temperature'}</span>
                </div>
                <div className="flex items-center gap-2 text-xs text-slate-600">
                  <Pill className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                  <span className="font-bold text-slate-900">{c._count?.medicines || 0}</span>
                  <span className="text-slate-400">medicines registered</span>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Delete Confirmation Modal */}
      <ConfirmModal
        isOpen={deleteConfirm.isOpen}
        loading={deleteConfirm.loading}
        title="Delete Therapeutic Category"
        message={`Are you sure you want to delete category "${deleteConfirm.category?.name}"? Any medicines assigned to this category may lose their categorization.`}
        confirmText="Delete Category"
        cancelText="Cancel"
        variant="danger"
        onClose={() => setDeleteConfirm({ isOpen: false, category: null, loading: false })}
        onConfirm={confirmDeleteCategory}
      />

      {/* Add / Edit Modal */}
      <Modal
        isOpen={isModalOpen}
        onClose={() => setIsModalOpen(false)}
        title={isEditing ? 'Edit Category' : 'Create Therapeutic Category'}
      >
        <form onSubmit={handleSubmit} className="space-y-4">
          {formError && (
            <div className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-xs">
              {formError}
            </div>
          )}

          <div>
            <label className="block text-xs font-bold text-slate-700 mb-1">Category Name *</label>
            <input
              type="text"
              required
              value={formData.name}
              onChange={(e) => setFormData({ ...formData, name: e.target.value })}
              placeholder="e.g. Cardiovascular & Antihypertensives"
              className="w-full"
            />
          </div>

          <div>
            <label className="block text-xs font-bold text-slate-700 mb-1">
              Storage Temperature Requirement
            </label>
            <input
              type="text"
              value={formData.storageTemp}
              onChange={(e) => setFormData({ ...formData, storageTemp: e.target.value })}
              placeholder="e.g. 2°C - 8°C Cold Chain or 15°C - 25°C Room Temperature"
              className="w-full"
            />
          </div>

          <div>
            <label className="block text-xs font-bold text-slate-700 mb-1">Description</label>
            <textarea
              rows={3}
              value={formData.description}
              onChange={(e) => setFormData({ ...formData, description: e.target.value })}
              placeholder="Therapeutic purpose and medical classification..."
              className="w-full"
            />
          </div>

          <div className="flex items-center justify-end gap-3 pt-4 border-t border-slate-100">
            <button
              type="button"
              onClick={() => setIsModalOpen(false)}
              className="btn-secondary"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={formLoading}
              className="btn-primary"
            >
              {formLoading ? 'Saving...' : isEditing ? 'Save Changes' : 'Create Category'}
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
