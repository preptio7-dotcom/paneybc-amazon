'use client'

import { useEffect, useState } from 'react'
import { useRouter, useSearchParams } from 'next/navigation'
import { useAuth } from '@/lib/auth-context'
import { useSubscriptionStatus } from '@/hooks/use-subscription-status'
import { useToast } from '@/hooks/use-toast'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { Textarea } from '@/components/ui/textarea'
import { AlertCircle, CheckCircle2, Upload } from 'lucide-react'
import Link from 'next/link'
import { DEFAULT_ONETIME_PRICE_PKR } from '@/lib/copy'

type PaymentMethodInfo = {
  id: string
  type: string
  displayName: string
  accountTitle?: string
  accountNumberOrId?: string
  additionalInfo?: any
}

type SubscriptionFormData = {
  plan: 'one_month' | 'lifetime'
  paymentMethodId: string
  paymentProofFile: File | null
  paymentDetails: string
}

type AppliedReferral = {
  code: string
  influencerName: string
  planId: string
  planName: string
  basePricePkr: number
  discountPkr: number
  studentPricePkr: number
}

export default function BuySubscriptionContent({
  initialOnetimePkr = DEFAULT_ONETIME_PRICE_PKR,
}: {
  initialOnetimePkr?: number
}) {
  const { user, loading } = useAuth()
  const { isSubscribed, refreshStatus } = useSubscriptionStatus()
  const router = useRouter()
  const searchParams = useSearchParams()
  const { toast } = useToast()

  const [isSubmitting, setIsSubmitting] = useState(false)
  const [paymentMethods, setPaymentMethods] = useState<PaymentMethodInfo[]>([])
  const [selectedPaymentDetails, setSelectedPaymentDetails] = useState<PaymentMethodInfo | null>(null)
  const [paymentProofPreview, setPaymentProofPreview] = useState<string | null>(null)
  const [referralCode, setReferralCode] = useState('')
  const [appliedReferral, setAppliedReferral] = useState<AppliedReferral | null>(null)
  const [referralError, setReferralError] = useState('')
  const [checkingReferral, setCheckingReferral] = useState(false)
  const [formData, setFormData] = useState<SubscriptionFormData>({
    plan: 'lifetime',
    paymentMethodId: '',
    paymentProofFile: null,
    paymentDetails: '',
  })
  // Price is server-rendered from admin paywall settings (same source as /pricing)
  const onetimePkr = initialOnetimePkr

  const applyReferralCode = async (rawCode: string) => {
    const code = rawCode.trim().toUpperCase()
    if (!code) {
      setAppliedReferral(null)
      setReferralError('')
      return true
    }
    setCheckingReferral(true)
    setReferralError('')
    try {
      const response = await fetch(`/api/earn-with-preptio/validate-code?code=${encodeURIComponent(code)}`)
      const data = await response.json()
      if (!response.ok || !data.valid) {
        setAppliedReferral(null)
        setReferralError(data.error || 'Referral code is invalid or inactive')
        return false
      }
      setAppliedReferral(data as AppliedReferral)
      return true
    } catch {
      setAppliedReferral(null)
      setReferralError('Could not validate referral code')
      return false
    } finally {
      setCheckingReferral(false)
    }
  }

  // Update plan / referral from search params when component mounts
  useEffect(() => {
    const plan = searchParams.get('plan')
    if (plan === 'one_month') {
      setFormData(prev => ({ ...prev, plan }))
    }
    const ref = (searchParams.get('ref') || '').trim().toUpperCase()
    if (ref) {
      setReferralCode(ref)
      applyReferralCode(ref)
    }
  }, [searchParams])

  // Fetch payment methods
  useEffect(() => {
    const fetchPaymentMethods = async () => {
      try {
        const response = await fetch('/api/subscription/payment-methods')
        if (!response.ok) throw new Error('Failed to load payment methods')
        const data = await response.json()
        setPaymentMethods(data)
        if (data.length > 0) {
          setFormData(prev => ({ ...prev, paymentMethodId: data[0].id }))
          setSelectedPaymentDetails(data[0])
        }
      } catch (error) {
        toast({
          title: 'Error',
          description: 'Failed to load payment methods',
          variant: 'destructive',
        })
      }
    }

    fetchPaymentMethods()
  }, [toast])

  // Redirect if not authenticated or not a student
  useEffect(() => {
    if (!loading && (!user || user.role !== 'student')) {
      router.push('/auth/login')
    }
  }, [user, loading, router])

  // Refresh subscription status when page is visited
  useEffect(() => {
    refreshStatus()
  }, [refreshStatus])

  // Show notification when subscription is active
  useEffect(() => {
    if (isSubscribed) {
      toast({
        title: '✅ You Already Have Full Access',
        description: 'Your account already has access to all practice tests.',
      })
    }
  }, [isSubscribed, toast])

  const handlePaymentMethodChange = (methodId: string) => {
    const method = paymentMethods.find(m => m.id === methodId)
    setFormData(prev => ({ ...prev, paymentMethodId: methodId }))
    setSelectedPaymentDetails(method || null)
  }

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    if (file) {
      if (file.size > 10 * 1024 * 1024) {
        toast({
          title: 'File too large',
          description: 'Please upload a file smaller than 10MB',
          variant: 'destructive',
        })
        return
      }

      if (!['image/jpeg', 'image/png', 'image/webp', 'application/pdf'].includes(file.type)) {
        toast({
          title: 'Invalid file type',
          description: 'Please upload an image (JPG, PNG, WebP) or PDF',
          variant: 'destructive',
        })
        return
      }

      setFormData(prev => ({ ...prev, paymentProofFile: file }))

      // Create preview
      if (file.type.startsWith('image/')) {
        const reader = new FileReader()
        reader.onload = (e) => {
          setPaymentProofPreview(e.target?.result as string)
        }
        reader.readAsDataURL(file)
      } else {
        setPaymentProofPreview(`📄 ${file.name}`)
      }
    }
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()

    // Validation
    if (!formData.paymentMethodId) {
      toast({
        title: 'Missing field',
        description: 'Please select a payment method',
        variant: 'destructive',
      })
      return
    }

    if (!formData.paymentProofFile) {
      toast({
        title: 'Missing file',
        description: 'Please upload proof of payment',
        variant: 'destructive',
      })
      return
    }

    if (referralCode.trim()) {
      const valid = appliedReferral?.code === referralCode.trim().toUpperCase()
        ? true
        : await applyReferralCode(referralCode)
      if (!valid) {
        toast({
          title: 'Invalid referral code',
          description: referralError || 'This referral code is invalid or inactive',
          variant: 'destructive',
        })
        return
      }
    }

    try {
      setIsSubmitting(true)

      // Upload file and create subscription request
      const formDataToSend = new FormData()
      formDataToSend.append('plan', formData.plan)
      formDataToSend.append('paymentMethodId', formData.paymentMethodId)
      formDataToSend.append('paymentProofFile', formData.paymentProofFile)
      formDataToSend.append('paymentDetails', formData.paymentDetails)
      if (appliedReferral) {
        formDataToSend.append('referralCode', appliedReferral.code)
      }

      const response = await fetch('/api/subscription/request', {
        method: 'POST',
        body: formDataToSend,
      })

      if (!response.ok) {
        const error = await response.json()
        throw new Error(error.error || 'Failed to submit subscription request')
      }

      toast({
        title: 'Success',
        description: 'Your subscription request has been submitted. Our team will review it shortly.',
      })

      // The dashboard gate shows the pending-approval screen until an admin approves.
      router.push('/dashboard')
    } catch (error: any) {
      toast({
        title: 'Error',
        description: error.message || 'Failed to submit subscription request',
        variant: 'destructive',
      })
    } finally {
      setIsSubmitting(false)
    }
  }

  if (loading) {
    return (
      <main className="min-h-screen bg-background-light flex items-center justify-center">
        <div className="text-center">
          <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600 mx-auto mb-4"></div>
          <p className="text-text-light">Loading...</p>
        </div>
      </main>
    )
  }

  if (!user || user.role !== 'student') {
    return null
  }

  const effectivePricePkr = appliedReferral
    ? Math.min(onetimePkr, appliedReferral.studentPricePkr)
    : onetimePkr
  const planPrice = effectivePricePkr.toLocaleString()
  const planDuration = 'One-time payment'

  return (
    <main className="min-h-screen bg-background-light py-6 md:py-12">
      <div className="w-full max-w-2xl mx-auto px-4">
        {/* Already Subscribed Message */}
        {isSubscribed && (
          <Card className="mb-6 border-2 border-green-200 bg-green-50">
            <CardContent className="pt-6">
              <div className="flex items-center gap-3">
                <CheckCircle2 className="w-6 h-6 text-green-600 flex-shrink-0" />
                <div>
                  <h2 className="text-lg md:text-xl font-bold text-green-900">
                    ✅ You Already Have Full Access
                  </h2>
                  <p className="text-sm text-green-800 mt-1">
                    Your account already has access to all practice tests.
                  </p>
                </div>
              </div>
            </CardContent>
          </Card>
        )}

        {/* Only show form if no active subscription */}
        {!isSubscribed && (
          <>
            {/* Header */}
            <div className="mb-6 md:mb-8">
              <Link href="/dashboard" className="text-blue-600 hover:text-blue-700 text-sm font-medium">
                ← Back to Dashboard
              </Link>
              <h1 className="text-2xl md:text-3xl font-bold text-text-dark mt-4 mb-2">Unlock Full Access</h1>
              <p className="text-text-light text-sm md:text-base">Complete your one-time payment to unlock full test access</p>
            </div>

        {/* Account sharing / resale warning */}
        <div className="mb-6 rounded-lg border-2 border-red-200 bg-red-50 p-4 text-sm text-red-800">
          <p className="font-bold uppercase tracking-wide">Account sharing or selling is strictly prohibited</p>
          <p className="mt-1 leading-relaxed">
            Your account is for one user only. Sharing, renting, or selling access is detected through IP
            and activity monitoring, and will result in a permanent ban without refund.
          </p>
        </div>

        {/* Plan Summary */}
        <Card className="mb-6 bg-gradient-to-r from-blue-50 to-indigo-50 border-blue-200">
          <CardContent className="pt-6">
            <div className="flex flex-col md:flex-row justify-between md:items-center gap-4">
              <div>
                <p className="text-sm text-text-light mb-1">Selected Plan</p>
                <h2 className="text-xl md:text-2xl font-bold text-text-dark">
                  Full Access
                </h2>
              </div>
              <div className="md:text-right">
                <p className="text-3xl md:text-4xl font-bold text-blue-600">PKR {planPrice}</p>
                <p className="text-xs text-text-light mt-1">{planDuration}</p>
                {appliedReferral && (
                  <p className="text-xs font-semibold text-emerald-700 mt-1">
                    PKR {appliedReferral.discountPkr} referral discount applied
                  </p>
                )}
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Form */}
        <Card>
          <CardHeader>
            <CardTitle>Complete Your Details</CardTitle>
            <CardDescription>Your information is pre-filled from your account</CardDescription>
          </CardHeader>
          <CardContent>
            <form onSubmit={handleSubmit} className="space-y-6">
              {/* User Information - Read Only */}
              <div className="bg-gray-50 p-4 rounded-lg space-y-4">
                <h3 className="font-semibold text-text-dark mb-4">Your Information</h3>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div>
                    <Label className="text-sm text-text-light mb-1 block">Username</Label>
                    <Input
                      type="text"
                      value={user.name || ''}
                      disabled
                      className="bg-white"
                    />
                  </div>
                  <div>
                    <Label className="text-sm text-text-light mb-1 block">Email</Label>
                    <Input
                      type="email"
                      value={user.email || ''}
                      disabled
                      className="bg-white"
                    />
                  </div>
                </div>
              </div>

              {/* Plan Summary (one-time only) */}
              <div>
                <Label className="text-base font-semibold text-text-dark mb-4 block">Plan</Label>
                <div className="flex items-center justify-between gap-3 p-4 border border-emerald-200 rounded-lg bg-emerald-50">
                  <div>
                    <div className="font-semibold text-text-dark">Full Access — one-time payment</div>
                    <div className="text-xs text-text-light">Lifetime access to all practice tests</div>
                  </div>
                  <div className="font-bold text-text-dark">PKR {effectivePricePkr.toLocaleString()}</div>
                </div>
              </div>

              {/* Optional Referral Code */}
              <div>
                <Label htmlFor="referral-code" className="text-sm font-medium text-text-dark mb-2 block">
                  Referral Code (Optional)
                </Label>
                <div className="flex gap-2">
                  <Input
                    id="referral-code"
                    type="text"
                    placeholder="Enter a partner's referral code"
                    value={referralCode}
                    onChange={(e) => {
                      setReferralCode(e.target.value.toUpperCase())
                      setAppliedReferral(null)
                      setReferralError('')
                    }}
                    className="uppercase"
                  />
                  <Button
                    type="button"
                    variant="outline"
                    disabled={checkingReferral || !referralCode.trim()}
                    onClick={() => applyReferralCode(referralCode)}
                  >
                    {checkingReferral ? 'Checking…' : 'Apply'}
                  </Button>
                </div>
                {appliedReferral && (
                  <p className="text-xs text-emerald-700 font-medium mt-2">
                    ✓ Code {appliedReferral.code} applied — PKR {appliedReferral.discountPkr} off via {appliedReferral.influencerName}
                  </p>
                )}
                {referralError && (
                  <p className="text-xs text-red-600 font-medium mt-2">{referralError}</p>
                )}
              </div>

              {/* Payment Method Selection */}
              <div>
                <Label htmlFor="payment-method" className="text-base font-semibold text-text-dark mb-2 block">
                  Select Payment Method
                </Label>
                <Select value={formData.paymentMethodId} onValueChange={handlePaymentMethodChange}>
                  <SelectTrigger id="payment-method">
                    <SelectValue placeholder="Choose a payment method" />
                  </SelectTrigger>
                  <SelectContent>
                    {paymentMethods.map(method => (
                      <SelectItem key={method.id} value={method.id}>
                        {method.displayName}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              {/* Payment Method Details */}
              {selectedPaymentDetails && (
                <div className="bg-blue-50 border border-blue-200 rounded-lg p-4">
                  <h4 className="font-semibold text-text-dark mb-3">Payment Details for {selectedPaymentDetails.displayName}</h4>
                  
                  {selectedPaymentDetails.type === 'nayapay' && (
                    <div className="space-y-2 text-sm">
                      <p><span className="font-semibold">Method:</span> Nayapay</p>
                      {selectedPaymentDetails.accountTitle && (
                        <p><span className="font-semibold">Account:</span> {selectedPaymentDetails.accountTitle}</p>
                      )}
                      {selectedPaymentDetails.additionalInfo?.nayapayId && (
                        <p><span className="font-semibold">ID:</span> {selectedPaymentDetails.additionalInfo.nayapayId}</p>
                      )}
                    </div>
                  )}

                  {selectedPaymentDetails.type === 'easypaisa' && (
                    <div className="space-y-2 text-sm">
                      <p><span className="font-semibold">Method:</span> Easypaisa</p>
                      {selectedPaymentDetails.accountTitle && (
                        <p><span className="font-semibold">Account:</span> {selectedPaymentDetails.accountTitle}</p>
                      )}
                      {selectedPaymentDetails.accountNumberOrId && (
                        <p><span className="font-semibold">Account Number:</span> {selectedPaymentDetails.accountNumberOrId}</p>
                      )}
                    </div>
                  )}

                  {selectedPaymentDetails.type === 'bank_account' && (
                    <div className="space-y-2 text-sm">
                      <p><span className="font-semibold">Method:</span> Bank Transfer</p>
                      {selectedPaymentDetails.accountTitle && (
                        <p><span className="font-semibold">Account Title:</span> {selectedPaymentDetails.accountTitle}</p>
                      )}
                      {selectedPaymentDetails.accountNumberOrId && (
                        <p><span className="font-semibold">Account Number:</span> {selectedPaymentDetails.accountNumberOrId}</p>
                      )}
                      {selectedPaymentDetails.additionalInfo?.bankName && (
                        <p><span className="font-semibold">Bank:</span> {selectedPaymentDetails.additionalInfo.bankName}</p>
                      )}
                    </div>
                  )}
                </div>
              )}

              {/* File Upload */}
              <div>
                <Label className="text-base font-semibold text-text-dark mb-2 block">
                  Upload Proof of Payment <span className="text-red-600">*</span>
                </Label>
                <p className="text-xs text-text-light mb-3">
                  Upload a screenshot showing your payment (JPG, PNG, WebP, or PDF). Max 10MB.
                </p>

                <div className="space-y-3">
                  <div className="border-2 border-dashed border-gray-300 rounded-lg p-6 text-center hover:border-blue-400 transition-colors">
                    <input
                      type="file"
                      accept="image/jpeg,image/png,image/webp,application/pdf"
                      onChange={handleFileChange}
                      className="hidden"
                      id="payment-proof"
                      required
                    />
                    <label htmlFor="payment-proof" className="cursor-pointer block">
                      <Upload className="w-8 h-8 text-gray-400 mx-auto mb-2" />
                      <p className="font-semibold text-text-dark">Click to upload</p>
                      <p className="text-xs text-text-light">or drag and drop</p>
                    </label>
                  </div>

                  {paymentProofPreview && (
                    <div className="bg-green-50 border border-green-200 rounded-lg p-4">
                      <div className="flex items-start gap-3">
                        <CheckCircle2 className="w-5 h-5 text-green-600 flex-shrink-0 mt-0.5" />
                        <div className="flex-1 min-w-0">
                          {paymentProofPreview.startsWith('data:') ? (
                            <img src={paymentProofPreview} alt="Preview" className="max-w-full h-auto rounded" />
                          ) : (
                            <p className="text-sm text-green-800">{paymentProofPreview}</p>
                          )}
                        </div>
                      </div>
                    </div>
                  )}
                </div>
              </div>

              {/* Optional Details */}
              <div>
                <Label htmlFor="payment-details" className="text-sm font-medium text-text-dark mb-2 block">
                  Additional Notes (Optional)
                </Label>
                <Textarea
                  id="payment-details"
                  placeholder="Any additional details about your payment (reference number, transaction ID, etc.)"
                  value={formData.paymentDetails}
                  onChange={(e) => setFormData(prev => ({ ...prev, paymentDetails: e.target.value }))}
                  className="min-h-24"
                />
              </div>

              {/* Info Alert */}
              <div className="bg-amber-50 border border-amber-200 rounded-lg p-4 flex gap-3">
                <AlertCircle className="w-5 h-5 text-amber-600 flex-shrink-0 mt-0.5" />
                <div className="text-sm text-amber-800">
                  <p className="font-semibold mb-1">Verification Required</p>
                  <p>Our admin team will verify your payment and approve your request. You'll be notified once your subscription is active.</p>
                </div>
              </div>

              {/* Submit Button */}
              <Button
                type="submit"
                disabled={isSubmitting || !formData.paymentProofFile}
                className="w-full bg-blue-600 hover:bg-blue-700 text-white font-semibold py-3"
              >
                {isSubmitting ? 'Submitting...' : 'Submit Subscription Request'}
              </Button>
            </form>
          </CardContent>
        </Card>

        {/* Footer */}
        <p className="text-center text-xs text-text-light mt-6">
          By submitting, you agree to our terms. Your information is secure and will only be used for subscription verification.
        </p>
          </>
        )}
      </div>
    </main>
  )
}
