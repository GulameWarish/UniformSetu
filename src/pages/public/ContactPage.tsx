import { Mail, MapPin, Phone, Clock } from 'lucide-react';
import { EnquiryForm } from '../../components/EnquiryModal';

export function ContactPage() {
  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-14">
      <div className="max-w-2xl mb-10">
        <span className="text-xs font-bold uppercase tracking-wider text-amber-700">Get in Touch</span>
        <h1 className="text-3xl sm:text-4xl font-extrabold text-[#0F2A4A] mt-2">
          Contact UniformSetu
        </h1>
        <p className="text-slate-600 mt-2 text-sm sm:text-base">
          Have a bulk uniform requirement, custom school branding request, or fabric sample enquiry? Send us a message below.
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        <div className="space-y-4">
          <div className="bg-white rounded-2xl border border-slate-200 p-6 space-y-4">
            <div className="flex items-start gap-3">
              <Phone className="w-5 h-5 text-[#0F2A4A] mt-0.5" />
              <div>
                <p className="text-sm font-bold text-slate-900">Phone</p>
                <p className="text-sm text-slate-600">+91 98765 43210</p>
              </div>
            </div>
            <div className="flex items-start gap-3">
              <Mail className="w-5 h-5 text-[#0F2A4A] mt-0.5" />
              <div>
                <p className="text-sm font-bold text-slate-900">Email</p>
                <p className="text-sm text-slate-600">sales@uniformsetu.com</p>
              </div>
            </div>
            <div className="flex items-start gap-3">
              <MapPin className="w-5 h-5 text-[#0F2A4A] mt-0.5" />
              <div>
                <p className="text-sm font-bold text-slate-900">Central Warehouse & Office</p>
                <p className="text-sm text-slate-600">Industrial Textile Estate, India</p>
              </div>
            </div>
            <div className="flex items-start gap-3">
              <Clock className="w-5 h-5 text-[#0F2A4A] mt-0.5" />
              <div>
                <p className="text-sm font-bold text-slate-900">Business Hours</p>
                <p className="text-sm text-slate-600">Monday – Saturday, 9:30 AM – 6:30 PM</p>
              </div>
            </div>
          </div>
        </div>

        <div className="lg:col-span-2 bg-white rounded-2xl border border-slate-200 p-6 sm:p-8">
          <h2 className="text-xl font-bold text-[#0F2A4A] mb-5">Send an Enquiry</h2>
          <EnquiryForm />
        </div>
      </div>
    </div>
  );
}
