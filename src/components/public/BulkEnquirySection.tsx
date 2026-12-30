import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { Send, CheckCircle2, Loader2 } from 'lucide-react';
import { useToast } from '../../context/ToastContext';

const bulkSchema = z.object({
  school_name: z.string().min(2, 'Enter school or institution name'),
  contact_person: z.string().min(2, 'Enter contact person name'),
  phone: z.string().min(10, 'Enter valid phone number').max(15),
  email: z.string().email('Enter valid email address'),
  city: z.string().min(2, 'Enter city'),
  categories: z.string().min(2, 'Specify required uniform categories'),
  quantity: z.string().min(1, 'Enter approximate student quantity'),
  message: z.string().min(5, 'Share brief requirements'),
  botcheck: z.union([z.string(), z.boolean()]).optional(),
});

type BulkFormValues = z.infer<typeof bulkSchema>;

export function BulkEnquirySection({ defaultCategory = '' }: { defaultCategory?: string }) {
  const { showToast } = useToast();
  const [submitted, setSubmitted] = useState(false);

  const {
    register,
    handleSubmit,
    reset,
    formState: { errors, isSubmitting },
  } = useForm<BulkFormValues>({
    resolver: zodResolver(bulkSchema),
    defaultValues: {
      city: 'Patna, Bihar',
      categories: defaultCategory,
      quantity: '100',
    },
  });

  const onSubmit = async (values: BulkFormValues) => {
    if (values.botcheck) return;
    const { botcheck: _botcheck, ...cleanValues } = values;
    const accessKey = import.meta.env.VITE_WEB3FORMS_ACCESS_KEY as string | undefined;
    if (!accessKey || accessKey.includes('your-web3forms')) {
      showToast('Web3Forms access key is not configured.', 'error');
      return;
    }

    try {
      const res = await fetch('https://api.web3forms.com/submit', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
        body: JSON.stringify({
          access_key: accessKey,
          subject: `UniformSetu Institutional Quote: ${cleanValues.school_name} (${cleanValues.city})`,
          from_name: 'UniformSetu Institutional Portal',
          ...cleanValues,
        }),
      });
      const raw = await res.text();
      const data = raw ? JSON.parse(raw) : {};
      if (res.ok && data.success) {
        setSubmitted(true);
        showToast('Institutional quote request sent!', 'success');
        reset();
      } else {
        showToast(
          data.message || `Web3Forms rejected request (HTTP ${res.status}). Check domain settings in Web3Forms.`,
          'error'
        );
      }
    } catch {
      showToast('Network error while submitting request.', 'error');
    }
  };

  return (
    <section id="bulk-enquiry" className="py-24 bg-[radial-gradient(circle_at_bottom_right,#3b0d1e_0%,#11060b_60%,#090507_100%)] border-t border-white/10">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 grid grid-cols-1 lg:grid-cols-12 gap-12 items-start">
        <div className="lg:col-span-5 space-y-5">
          <span className="text-xs uppercase tracking-[0.28em] text-amber-300 font-semibold">
            Institutional Supply
          </span>
          <h2 className="font-editorial text-4xl sm:text-5xl font-semibold text-white leading-tight">
            Uniforms That Bring Every School <span className="italic text-amber-300">Together.</span>
          </h2>
          <p className="text-sm text-stone-300 leading-relaxed">
            Complete uniform solutions for schools and educational institutions across India. Share your institution’s requirements for fabric swatches and bulk pricing.
          </p>
          <div className="pt-4 space-y-2 text-xs text-stone-300 border-t border-white/10">
            <p><strong className="text-amber-300">Direct Phone:</strong> +91 9525532562</p>
            <p><strong className="text-amber-300">Email:</strong> gulamewarish777@gmail.com</p>
            <p><strong className="text-amber-300">Hub Location:</strong> Patna, Bihar, India</p>
          </div>
        </div>

        <div className="lg:col-span-7 bg-white/[0.05] backdrop-blur-xl border border-white/15 rounded-3xl p-6 sm:p-8">
          {submitted ? (
            <div className="py-10 text-center space-y-3">
              <CheckCircle2 className="w-12 h-12 text-emerald-400 mx-auto" />
              <h3 className="font-editorial text-2xl font-semibold text-white">Quote Request Received</h3>
              <p className="text-xs text-stone-300 max-w-md mx-auto">
                Thank you for reaching out to UniformSetu. Our institutional team will contact you shortly.
              </p>
              <button
                type="button"
                onClick={() => setSubmitted(false)}
                className="mt-4 px-5 py-2.5 rounded-full bg-amber-400 text-black text-xs font-semibold cursor-pointer"
              >
                Send Another Request
              </button>
            </div>
          ) : (
            <form onSubmit={handleSubmit(onSubmit)} className="space-y-4 text-xs">
              <input type="checkbox" className="hidden" tabIndex={-1} autoComplete="off" {...register('botcheck')} />
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-stone-300 mb-1">School / Institution Name *</label>
                  <input {...register('school_name')} placeholder="St. Xavier's High School" className="w-full rounded-xl bg-black/40 border border-white/15 px-3.5 py-2.5 text-white placeholder:text-stone-500" />
                  {errors.school_name && <p className="text-rose-400 mt-1">{errors.school_name.message}</p>}
                </div>
                <div>
                  <label className="block text-stone-300 mb-1">Contact Person *</label>
                  <input {...register('contact_person')} placeholder="Principal / Coordinator" className="w-full rounded-xl bg-black/40 border border-white/15 px-3.5 py-2.5 text-white placeholder:text-stone-500" />
                  {errors.contact_person && <p className="text-rose-400 mt-1">{errors.contact_person.message}</p>}
                </div>
                <div>
                  <label className="block text-stone-300 mb-1">Phone Number *</label>
                  <input {...register('phone')} placeholder="+91 9525532562" className="w-full rounded-xl bg-black/40 border border-white/15 px-3.5 py-2.5 text-white placeholder:text-stone-500" />
                  {errors.phone && <p className="text-rose-400 mt-1">{errors.phone.message}</p>}
                </div>
                <div>
                  <label className="block text-stone-300 mb-1">Email Address *</label>
                  <input type="email" {...register('email')} placeholder="school@domain.edu.in" className="w-full rounded-xl bg-black/40 border border-white/15 px-3.5 py-2.5 text-white placeholder:text-stone-500" />
                  {errors.email && <p className="text-rose-400 mt-1">{errors.email.message}</p>}
                </div>
                <div>
                  <label className="block text-stone-300 mb-1">City *</label>
                  <input {...register('city')} placeholder="Patna, Bihar" className="w-full rounded-xl bg-black/40 border border-white/15 px-3.5 py-2.5 text-white placeholder:text-stone-500" />
                  {errors.city && <p className="text-rose-400 mt-1">{errors.city.message}</p>}
                </div>
                <div>
                  <label className="block text-stone-300 mb-1">Approx. Student Quantity *</label>
                  <input {...register('quantity')} placeholder="e.g. 250" className="w-full rounded-xl bg-black/40 border border-white/15 px-3.5 py-2.5 text-white placeholder:text-stone-500" />
                  {errors.quantity && <p className="text-rose-400 mt-1">{errors.quantity.message}</p>}
                </div>
              </div>

              <div>
                <label className="block text-stone-300 mb-1">Required Uniform Categories *</label>
                <input {...register('categories')} placeholder="School Shirts, Trousers, House Polos, Tracksuits, Ties" className="w-full rounded-xl bg-black/40 border border-white/15 px-3.5 py-2.5 text-white placeholder:text-stone-500" />
                {errors.categories && <p className="text-rose-400 mt-1">{errors.categories.message}</p>}
              </div>

              <div>
                <label className="block text-stone-300 mb-1">Message / Custom Crest Details *</label>
                <textarea rows={3} {...register('message')} placeholder="Share fabric preferences, house colors, or delivery timeline..." className="w-full rounded-xl bg-black/40 border border-white/15 px-3.5 py-2.5 text-white placeholder:text-stone-500" />
                {errors.message && <p className="text-rose-400 mt-1">{errors.message.message}</p>}
              </div>

              <button
                type="submit"
                disabled={isSubmitting}
                className="w-full inline-flex items-center justify-center gap-2 py-3.5 rounded-full bg-gradient-to-r from-rose-600 to-amber-500 text-white font-semibold hover:brightness-110 disabled:opacity-60 transition cursor-pointer"
              >
                {isSubmitting ? <Loader2 className="w-4 h-4 animate-spin" /> : <Send className="w-4 h-4" />}
                {isSubmitting ? 'Submitting...' : 'Request Institutional Quote'}
              </button>
            </form>
          )}
        </div>
      </div>
    </section>
  );
}
