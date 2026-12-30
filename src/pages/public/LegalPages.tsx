export function PrivacyPolicyPage() {
  return (
    <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-14 space-y-6">
      <h1 className="text-3xl font-extrabold text-[#0F2A4A]">Privacy Policy</h1>
      <p className="text-sm text-slate-500">Last updated: {new Date().getFullYear()}</p>
      <div className="bg-white rounded-2xl border border-slate-200 p-6 sm:p-8 space-y-4 text-sm text-slate-700 leading-relaxed">
        <p>
          UniformSetu respects your privacy. Information submitted through our public enquiry forms (such as your name, school name, email address, and phone number) is used solely to respond to your institutional or bulk uniform enquiry.
        </p>
        <p>
          We do not sell or rent customer or school contact details to third parties. Internal inventory records, pricing agreements, and order histories are strictly protected and accessible only to authorized UniformSetu administrators.
        </p>
        <p>
          For any privacy-related requests, please contact us at <a href="mailto:sales@uniformsetu.com" className="text-[#0F2A4A] underline">sales@uniformsetu.com</a>.
        </p>
      </div>
    </div>
  );
}

export function TermsPage() {
  return (
    <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-14 space-y-6">
      <h1 className="text-3xl font-extrabold text-[#0F2A4A]">Terms and Conditions</h1>
      <p className="text-sm text-slate-500">Last updated: {new Date().getFullYear()}</p>
      <div className="bg-white rounded-2xl border border-slate-200 p-6 sm:p-8 space-y-4 text-sm text-slate-700 leading-relaxed">
        <p>
          All product descriptions, available sizes, and color options displayed on the UniformSetu website are for institutional catalog reference. Final pricing, GST applicability, and delivery schedules are confirmed via official quotation and purchase order.
        </p>
        <p>
          Custom-manufactured uniforms with school-specific logos, crests, or custom colorways require formal approval of pre-production samples prior to bulk manufacturing.
        </p>
        <p>
          Returns and exchanges for standard sizing defects are governed by the agreed institutional supply terms recorded in our order management system.
        </p>
      </div>
    </div>
  );
}
