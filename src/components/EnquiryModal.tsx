import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { X, Send, CheckCircle2, Loader2 } from 'lucide-react';
import { useToast } from '../context/ToastContext';

const enquirySchema = z.object({
  name: z.string().min(2, 'Please enter your full name'),
  phone: z.string().min(10, 'Enter a valid 10-digit phone number').max(15),
  email: z.string().email('Enter a valid email address'),
  school_name: z.string().min(2, 'Please enter your school or institution name'),
  product_interest: z.string().min(2, 'Please specify product interest'),
  quantity: z.string().min(1, 'Please specify approximate quantity'),
  message: z.string().min(5, 'Please include a short message'),
  botcheck: z.union([z.string(), z.boolean()]).optional(),
});

export type EnquiryFormValues = z.infer<typeof enquirySchema>;

interface EnquiryFormProps {
  defaultProduct?: string;
  onSuccess?: () => void;
}

export function EnquiryForm({ defaultProduct = '', onSuccess }: EnquiryFormProps) {
  const { showToast } = useToast();
  const [submitted, setSubmitted] = useState(false);

  const {
    register,
    handleSubmit,
    reset,
    formState: { errors, isSubmitting },
  } = useForm<EnquiryFormValues>({
    resolver: zodResolver(enquirySchema),
    defaultValues: {
      product_interest: defaultProduct,
      quantity: '50',
    },
  });

  const onSubmit = async (values: EnquiryFormValues) => {
    if (values.botcheck) return; // Honeypot spam protection
    const { botcheck: _botcheck, ...cleanValues } = values;

    const accessKey = import.meta.env.VITE_WEB3FORMS_ACCESS_KEY as string | undefined;
    if (!accessKey || accessKey.includes('your-web3forms')) {
      showToast(
        'Web3Forms access key is not configured in .env (VITE_WEB3FORMS_ACCESS_KEY).',
        'error'
      );
      return;
    }

    try {
      const response = await fetch('https://api.web3forms.com/submit', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
        body: JSON.stringify({
          access_key: accessKey,
          subject: `UniformSetu Enquiry: ${cleanValues.product_interest} (${cleanValues.school_name})`,
          from_name: 'UniformSetu Website',
          ...cleanValues,
        }),
      });
      const raw = await response.text();
      const result = raw ? JSON.parse(raw) : {};
      if (response.ok && result.success) {
        setSubmitted(true);
        showToast('Your enquiry has been sent! Our team will contact you shortly.', 'success');
        reset();
        onSuccess?.();
      } else {
        showToast(
          result.message || `Unable to submit enquiry (HTTP ${response.status}).`,
          'error'
        );
      }
    } catch {
      showToast('Network error while submitting enquiry. Please try again.', 'error');
    }
  };

  if (submitted) {
    return (
      <div className="rounded-2xl bg-emerald-50 border border-emerald-200 p-8 text-center">
        <CheckCircle2 className="w-12 h-12 text-emerald-600 mx-auto mb-3" />
        <h3 className="text-lg font-bold text-emerald-950">Enquiry Received!</h3>
        <p className="text-sm text-emerald-800 mt-1">
          Thank you for contacting UniformSetu. Our school uniform specialist will reach out within 24 hours.
        </p>
        <button
          type="button"
          onClick={() => setSubmitted(false)}
          className="mt-5 inline-flex items-center px-4 py-2 rounded-lg bg-emerald-700 text-white text-sm font-medium hover:bg-emerald-800"
        >
          Send Another Enquiry
        </button>
      </div>
    );
  }

  return (
    <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
      <input type="checkbox" className="hidden" tabIndex={-1} autoComplete="off" {...register('botcheck')} />

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <div>
          <label className="block text-sm font-medium text-slate-700 mb-1">Full Name *</label>
          <input
            type="text"
            placeholder="Rajesh Sharma"
            {...register('name')}
            className="w-full rounded-lg border border-slate-300 px-3.5 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-[#0F2A4A]"
          />
          {errors.name && <p className="text-xs text-red-600 mt-1">{errors.name.message}</p>}
        </div>
        <div>
          <label className="block text-sm font-medium text-slate-700 mb-1">Phone Number *</label>
          <input
            type="tel"
            placeholder="+91 98765 43210"
            {...register('phone')}
            className="w-full rounded-lg border border-slate-300 px-3.5 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-[#0F2A4A]"
          />
          {errors.phone && <p className="text-xs text-red-600 mt-1">{errors.phone.message}</p>}
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <div>
          <label className="block text-sm font-medium text-slate-700 mb-1">Email Address *</label>
          <input
            type="email"
            placeholder="principal@school.edu.in"
            {...register('email')}
            className="w-full rounded-lg border border-slate-300 px-3.5 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-[#0F2A4A]"
          />
          {errors.email && <p className="text-xs text-red-600 mt-1">{errors.email.message}</p>}
        </div>
        <div>
          <label className="block text-sm font-medium text-slate-700 mb-1">School / Institution Name *</label>
          <input
            type="text"
            placeholder="ABC Public School"
            {...register('school_name')}
            className="w-full rounded-lg border border-slate-300 px-3.5 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-[#0F2A4A]"
          />
          {errors.school_name && <p className="text-xs text-red-600 mt-1">{errors.school_name.message}</p>}
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <div>
          <label className="block text-sm font-medium text-slate-700 mb-1">Product Interest *</label>
          <input
            type="text"
            placeholder="School Polo T-Shirts, Trousers..."
            {...register('product_interest')}
            className="w-full rounded-lg border border-slate-300 px-3.5 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-[#0F2A4A]"
          />
          {errors.product_interest && (
            <p className="text-xs text-red-600 mt-1">{errors.product_interest.message}</p>
          )}
        </div>
        <div>
          <label className="block text-sm font-medium text-slate-700 mb-1">Estimated Quantity *</label>
          <input
            type="text"
            placeholder="e.g. 100 units"
            {...register('quantity')}
            className="w-full rounded-lg border border-slate-300 px-3.5 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-[#0F2A4A]"
          />
          {errors.quantity && <p className="text-xs text-red-600 mt-1">{errors.quantity.message}</p>}
        </div>
      </div>

      <div>
        <label className="block text-sm font-medium text-slate-700 mb-1">Message / Requirements *</label>
        <textarea
          rows={3}
          placeholder="Share required sizes, colors, logo embroidery, or delivery timeline..."
          {...register('message')}
          className="w-full rounded-lg border border-slate-300 px-3.5 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-[#0F2A4A]"
        />
        {errors.message && <p className="text-xs text-red-600 mt-1">{errors.message.message}</p>}
      </div>

      <button
        type="submit"
        disabled={isSubmitting}
        className="w-full inline-flex items-center justify-center gap-2 rounded-xl bg-[#0F2A4A] px-5 py-3 text-sm font-semibold text-white hover:bg-[#163a66] disabled:opacity-60 transition cursor-pointer"
      >
        {isSubmitting ? <Loader2 className="w-4 h-4 animate-spin" /> : <Send className="w-4 h-4" />}
        {isSubmitting ? 'Sending Enquiry...' : 'Submit Enquiry'}
      </button>
    </form>
  );
}

interface EnquiryModalProps {
  isOpen: boolean;
  onClose: () => void;
  productName?: string;
}

export function EnquiryModal({ isOpen, onClose, productName }: EnquiryModalProps) {
  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 backdrop-blur-xs p-4">
      <div className="bg-white rounded-2xl shadow-2xl max-w-xl w-full max-h-[90vh] overflow-y-auto p-6">
        <div className="flex items-center justify-between pb-4 border-b border-slate-100 mb-5">
          <div>
            <h2 className="text-xl font-bold text-[#0F2A4A]">Request Bulk / School Quote</h2>
            <p className="text-xs text-slate-500 mt-0.5">
              Direct manufacturer pricing for schools, institutions & distributors.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-100"
            aria-label="Close modal"
          >
            <X className="w-5 h-5" />
          </button>
        </div>
        <EnquiryForm defaultProduct={productName} />
      </div>
    </div>
  );
}
