export function PrivacyPolicyPage() {
  return (
    <div className="pt-28 pb-20 max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 space-y-6">
      <h1 className="font-editorial text-4xl font-semibold text-white">Privacy Policy</h1>
      <p className="text-xs text-stone-400">Last updated: {new Date().getFullYear()}</p>
      <div className="rounded-2xl bg-white/[0.04] border border-white/10 p-6 sm:p-8 space-y-4 text-sm text-stone-300 leading-relaxed">
        <p>
          UniformSetu respects your privacy. Information submitted through our public enquiry forms (name, school name, email address, phone number, and city) is used solely to respond to your institutional uniform enquiry.
        </p>
        <p>
          Internal inventory records, pricing agreements, and order histories are strictly protected and accessible only to authorized UniformSetu administrators.
        </p>
        <p>
          For privacy requests, contact us at{' '}
          <a href="mailto:gulamewarish777@gmail.com" className="text-amber-300 underline">
            gulamewarish777@gmail.com
          </a>{' '}
          or +91 9525532562.
        </p>
      </div>
    </div>
  );
}

export function TermsPage() {
  return (
    <div className="pt-28 pb-20 max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 space-y-6">
      <h1 className="font-editorial text-4xl font-semibold text-white">Terms and Conditions</h1>
      <p className="text-xs text-stone-400">Last updated: {new Date().getFullYear()}</p>
      <div className="rounded-2xl bg-white/[0.04] border border-white/10 p-6 sm:p-8 space-y-4 text-sm text-stone-300 leading-relaxed">
        <p>
          All product descriptions, available sizes, and color options displayed on the UniformSetu website are for institutional catalog reference. Final pricing, GST applicability, and delivery schedules are confirmed via official quotation.
        </p>
        <p>
          Custom-manufactured uniforms with school-specific logos, crests, or custom colorways require pre-production sample approval prior to bulk manufacturing.
        </p>
      </div>
    </div>
  );
}
