import { availableStock, salePrice } from "../../assets/catalog";
import { useState, useEffect, useContext, useMemo } from "react";
import { StoreContext } from "../../components/Context/StoreContext";
import { Link, Navigate, useLocation, useNavigate } from "react-router-dom";
import { toast } from "react-toastify";
import {
  FaLock,
  FaCheck,
  FaArrowRight,
  FaCreditCard,
  FaMoneyBillWave,
  FaTruck,
  FaShippingFast,
} from "react-icons/fa";
import "./Checkout.css";
import {
  createOrder,
  handlePaymentVerification,
  placeOrderCOD,
  verifyPromoCode,
} from "../../services/services";

const razorpayKey = import.meta.env.VITE_RAZORPAY_KEY_ID;
const PLACEHOLDER_IMAGE = "/images/Lazy-Image.png";

const STEPS = [
  { id: 1, label: "Shipping" },
  { id: 2, label: "Delivery" },
  { id: 3, label: "Payment" },
];

const STEP_FIELDS = [
  ["email", "firstName", "lastName", "address", "city", "state", "zipCode", "phone"],
  [],
  [],
];

const VALIDATORS = {
  email: (v) => /^\S+@\S+\.\S+$/.test(v),
  firstName: (v) => v.trim().length > 1,
  lastName: (v) => v.trim().length > 1,
  address: (v) => v.trim().length > 5,
  city: (v) => v.trim().length > 2,
  state: (v) => v.trim().length > 3,
  zipCode: (v) => /^\d{6}$/.test(v),
  phone: (v) => /^\d{10}$/.test(v),
};

const EMPTY_FORM = {
  email: "",
  firstName: "",
  lastName: "",
  address: "",
  apartment: "",
  city: "",
  state: "",
  zipCode: "",
  phone: "",
};

const Checkout = () => {
  const {
    allProducts, user, catalogStatus, fetchProductsData, setCartData, setCartPreferences,
    shippingCost,
    expressShippingCost,
    token,
    authChecked,
  } = useContext(StoreContext);

  const { state } = useLocation();
  const selections = state?.owner && state.owner === user?._id && Array.isArray(state.items) ? state.items : [];
  const productsToOrder = selections.flatMap(({ _id, color, size, quantity }) => {
    const product = allProducts.find((item) => item._id === _id);
    return product ? [{ ...product, color, size, quantity }] : [];
  });
  const stockChanged = productsToOrder.length !== selections.length || productsToOrder.some((item) =>
    !Number.isInteger(item.quantity) || item.quantity < 1 || item.quantity > availableStock(item, item.color, item.size));
  const [orderComplete, setOrderComplete] = useState(null);
  const [activeStep, setActiveStep] = useState(1);
  const [isPlacingOrder, setIsPlacingOrder] = useState(false);
  const navigate = useNavigate();

  const [formData, setFormData] = useState(EMPTY_FORM);
  useEffect(() => {
    if (!user?._id) return;
    const [firstName, ...rest] = (user.name || "").trim().split(/\s+/);
    setFormData((prev) => ({
      ...prev,
      email: prev.email || user.email || "",
      firstName: prev.firstName || firstName,
      lastName: prev.lastName || rest.join(" "),
      address: prev.address || user.address || "",
      phone: prev.phone || String(user.phone || "").replace(/\D/g, "").slice(-10),
    }));
  }, [user]);
  const [paymentMethod, setPaymentMethod] = useState(razorpayKey ? "online" : "cod");
  const [deliverySpeed, setDeliverySpeed] = useState("Standard");
  const [appliedPromo, setAppliedPromo] = useState(null);
  const [promoCode, setPromoCode] = useState("");
  const [promoApplied, setPromoApplied] = useState(false);
  const [isPromoChecking, setIsPromoChecking] = useState(false);
  const [focused, setFocused] = useState({});
  const [validations, setValidations] = useState({});
  const [redirectingIn, setRedirectingIn] = useState(4);

  const deliveryFees = useMemo(
    () => ({ Standard: shippingCost, Express: expressShippingCost }),
    [shippingCost, expressShippingCost]
  );

  const safeSubtotal = productsToOrder.reduce((sum, item) => sum + salePrice(item) * item.quantity, 0);

  const discount = useMemo(() => {
    if (!promoApplied || !appliedPromo) return 0;

    const raw =
      appliedPromo.type === "Percentage"
        ? (safeSubtotal * Number(appliedPromo.value)) / 100
        : Number(appliedPromo.value);

    return Math.min(Math.max(raw, 0), safeSubtotal);
  }, [promoApplied, appliedPromo, safeSubtotal]);

  const shipping = deliveryFees[deliverySpeed] ?? 0;
  const total = Math.max(0, safeSubtotal - discount + shipping);

  const formatCurrency = (amount) =>
    (Number(amount) || 0).toLocaleString("en-IN", {
      style: "currency",
      currency: "INR",
      maximumFractionDigits: 0,
    });

  const isStepValid = (step) =>
    STEP_FIELDS[step - 1].every((field) => validations[field]);

  useEffect(() => {
    const next = {};
    Object.entries(VALIDATORS).forEach(([field, validate]) => {
      next[field] = validate(formData[field] || "");
    });
    setValidations(next);
  }, [formData]);

  useEffect(() => {
    if (!orderComplete) return;
    if (redirectingIn === 0) {
      navigate("/orders", { replace: true });
      return;
    }
    const timer = setTimeout(() => setRedirectingIn((seconds) => seconds - 1), 1000);
    return () => clearTimeout(timer);
  }, [orderComplete, redirectingIn, navigate]);

  const handleFormChange = (e) => {
    const { name, value } = e.target;

    setFormData((prev) => ({
      ...prev,
      [name]: name === "phone" ? value.replace(/\D/g, "").slice(0, 10) : value,
    }));
  };

  const handleFocus = (field) =>
    setFocused((prev) => ({ ...prev, [field]: true }));

  const handleBlur = (field) =>
    setFocused((prev) => ({ ...prev, [field]: false }));

  const handlePromoCode = async () => {
    if (!promoCode.trim() || isPromoChecking) return;

    setIsPromoChecking(true);
    try {
      const res = await verifyPromoCode(promoCode.trim());
      if (res.data.success) {
        setAppliedPromo(res.data.coupon);
        setPromoApplied(true);
        setPromoCode("");
        toast.success(`Promo code "${res.data.coupon.code}" applied`);
      } else {
        toast.error(res.data.message || "Invalid promo code!");
        setPromoCode("");
      }
    } catch (error) {
      toast.error("Could not verify the promo code. Please try again.");
      console.log(error);
    } finally {
      setIsPromoChecking(false);
    }
  };

  const handleRemovePromo = () => {
    setAppliedPromo(null);
    setPromoApplied(false);
  };

  const nextStep = () => {
    if (!isStepValid(activeStep)) {
      toast.error("Please complete all required fields.");
      return;
    }
    if (activeStep < 3) {
      setActiveStep(activeStep + 1);
      window.scrollTo({ top: 0, behavior: "smooth" });
    }
  };

  const prevStep = () => {
    if (activeStep > 1) {
      setActiveStep(activeStep - 1);
      window.scrollTo({ top: 0, behavior: "smooth" });
    }
  };

  // Use the photo of the colour the customer actually chose, not blindly the
  // first gallery image, so the summary matches what is actually ordered.
  const getItemImage = (item) =>
    item.colorImages?.find((entry) => entry.color === item.color)?.images?.[0]
      ?.url ||
    item.images?.[0]?.url ||
    PLACEHOLDER_IMAGE;

  const buildOrderItems = () =>
    productsToOrder.map((item) => ({
      productId: item._id,
      name: item.name,
      image: getItemImage(item),
      price: item.price,
      discount: item.discount,
      color: item.color,
      size: item.size,
      quantity: item.quantity,
    }));

  const startRedirectToOrders = () => {
    window.scrollTo({ top: 0, behavior: "smooth" });
    setOrderComplete({ amount: Math.floor(total) });
    navigate("/checkout", { replace: true, state: null });
    setRedirectingIn(4);

    setCartData({});
    setCartPreferences({});
    fetchProductsData();
  };

  const handlePlaceOrder = async () => {
    if (!token || isPlacingOrder || stockChanged) return;

    if (productsToOrder.length === 0) {
      toast.error("Your shopping bag is empty.");
      return;
    }

    if (!isStepValid(1)) {
      toast.error("Please complete your shipping details before ordering.");
      setActiveStep(1);
      return;
    }

    setIsPlacingOrder(true);

    const orderItems = buildOrderItems();
    const amount = Math.floor(total);
    const orderData = {
      userData: formData,
      items: orderItems,
      amount,
      shippingMethod: deliverySpeed,
    };

    try {
      if (paymentMethod === "online") {
        const { data } = await createOrder(token, amount, orderItems);

        if (!data.success) {
          setIsPlacingOrder(false);
          toast.error(
            data.message || "Failed to create order. Please try again."
          );
          return;
        }

        const openRazorpay = () => {
          if (typeof window.Razorpay === "undefined") {
            setIsPlacingOrder(false);
            toast.error("Payment gateway failed to load. Please try again.");
            return;
          }

          const options = {
            key: razorpayKey,
            amount: data.order.amount,
            currency: data.order.currency,
            name: "Clothography",
            description: "Clothography online payment",
            order_id: data.order.id,
            handler: async (razorpayData) => {
              try {
                const verification = await handlePaymentVerification(
                  token,
                  orderData,
                  razorpayData,
                  appliedPromo
                );
                if (!verification.data.success) throw new Error(verification.data.message || "Your payment could not be verified. Check your orders before trying again.");
                setIsPlacingOrder(false);
                startRedirectToOrders();
              } catch (error) {
                setIsPlacingOrder(false);
                toast.error(
                  error?.message ||
                    "Payment verification failed. Check your orders before trying again."
                );
                console.log(error);
              }
            },
            modal: {
              ondismiss: () => setIsPlacingOrder(false),
            },
            theme: { color: "#6D5E4A" },
            prefill: {
              name: `${formData.firstName} ${formData.lastName}`.trim(),
              email: formData.email,
              contact: formData.phone,
            },
          };

          new window.Razorpay(options).open();
        };

        if (window.Razorpay) {
          openRazorpay();
        } else {
          const script = document.createElement("script");
          script.src = "https://checkout.razorpay.com/v1/checkout.js";
          script.async = true;
          script.onload = openRazorpay;
          script.onerror = () => {
            setIsPlacingOrder(false);
            toast.error("Payment gateway failed to load. Please try again.");
          };
          document.body.appendChild(script);
        }
      } else {
        const { data } = await placeOrderCOD(token, orderData, appliedPromo);
        if (!data.success) throw new Error(data.message || "Your order could not be placed.");
        startRedirectToOrders();
      }
    } catch (error) {
      setIsPlacingOrder(false);
      toast.error(error.response?.data?.message || error.message || "Your order could not be placed.");
      console.log(error);
    }
  };

  if (orderComplete) {
    return (
      <div className="streamlined-checkout-container">
        <div className="order-success" data-aos="fade-up">
          <div className="success-icon">
            <FaCheck />
          </div>
          <h1 className="success-title">Order Placed Successfully</h1>
          <p className="success-subtitle">
            Your order is confirmed and will be shipped shortly.
          </p>
          <div className="order-details">
            <div className="order-detail-item">
              <span>Order Date</span>
              <span>{new Date().toLocaleDateString("en-IN")}</span>
            </div>
            <div className="order-detail-item">
              <span>Total Amount</span>
              <span>{formatCurrency(orderComplete.amount)}</span>
            </div>
            <div className="order-detail-item">
              <span>Payment Method</span>
              <span>
                {paymentMethod === "online" ? "Online Payment" : "Cash on Delivery"}
              </span>
            </div>
            <div className="order-detail-item">
              <span>Delivery</span>
              <span>{deliverySpeed}</span>
            </div>
            <div className="order-detail-item">
              <span>Promo Code</span>
              <span>{appliedPromo?.code || "No promo code applied"}</span>
            </div>
          </div>
          <p className="redirect-note">
            Redirecting to your orders in {redirectingIn}s
          </p>
        </div>
      </div>
    );
  }

  if (!authChecked || catalogStatus === "loading") return <p className="catalog-empty-state" role="status">Loading checkout…</p>;
  if (!token || !selections.length) return <Navigate to="/cart" replace />;
  if (catalogStatus === "error") return <div className="catalog-empty-state"><p>Checkout could not load your products.</p><button onClick={fetchProductsData}>Try again</button></div>;
  if (stockChanged) return <div className="catalog-empty-state"><h2>Availability has changed</h2><p>Review your size and quantity before placing the order.</p><Link to="/cart">Return to bag</Link></div>;

  return (
    <div className="checkout-container" data-aos="fade-up">
      <h1 className="checkout-title">Checkout</h1>

      <div className="checkout-header">
        <div
          className="checkout-steps"
          data-aos="fade-up"
          data-aos-delay={100 + 2 * 50}
        >
          {STEPS.map((step, index) => (
            <div key={step.id} className="step-wrapper">
              <div
                className={`step ${activeStep >= step.id ? "active" : ""} ${
                  activeStep > step.id ? "completed" : ""
                }`}
                aria-current={activeStep === step.id ? "step" : undefined}
              >
                <div className="step-number">
                  {activeStep > step.id ? <FaCheck /> : step.id}
                </div>
                <span>{step.label}</span>
              </div>
              {index < STEPS.length - 1 ? (
                <div className="step-connector" aria-hidden="true"></div>
              ) : null}
            </div>
          ))}
        </div>
      </div>

      <div
        className="checkout-content"
        data-aos="fade-up"
        data-aos-delay={100 + 5 * 50}
      >
        <div className="checkout-main">
          {activeStep === 1 && (
            <div className="checkout-step shipping-step">
              <div className="step-header">
                <h2>Shipping Information</h2>
                <span className="step-hint">All fields are required</span>
              </div>

              <div className="form-group">
                <div
                  className={`floating-input ${
                    focused.email || formData.email ? "has-value" : ""
                  } ${validations.email ? "is-valid" : ""} ${
                    formData.email && !validations.email ? "is-invalid" : ""
                  }`}
                >
                  <input
                    type="email"
                    id="email"
                    name="email"
                    value={formData.email}
                    onChange={handleFormChange}
                    onFocus={() => handleFocus("email")}
                    onBlur={() => handleBlur("email")}
                    autoComplete="email"
                    required
                  />
                  <label htmlFor="email">Email Address</label>
                  {validations.email && formData.email ? (
                    <FaCheck className="valid-icon" />
                  ) : null}
                </div>
              </div>

              <div className="form-row">
                <div className="form-group">
                  <div
                    className={`floating-input ${
                      focused.firstName || formData.firstName ? "has-value" : ""
                    } ${validations.firstName ? "is-valid" : ""}`}
                  >
                    <input
                      type="text"
                      id="firstName"
                      name="firstName"
                      value={formData.firstName}
                      onChange={handleFormChange}
                      onFocus={() => handleFocus("firstName")}
                      onBlur={() => handleBlur("firstName")}
                      autoComplete="given-name"
                      required
                    />
                    <label htmlFor="firstName">First Name</label>
                    {validations.firstName && formData.firstName ? (
                      <FaCheck className="valid-icon" />
                    ) : null}
                  </div>
                </div>
                <div className="form-group">
                  <div
                    className={`floating-input ${
                      focused.lastName || formData.lastName ? "has-value" : ""
                    } ${validations.lastName ? "is-valid" : ""}`}
                  >
                    <input
                      type="text"
                      id="lastName"
                      name="lastName"
                      value={formData.lastName}
                      onChange={handleFormChange}
                      onFocus={() => handleFocus("lastName")}
                      onBlur={() => handleBlur("lastName")}
                      autoComplete="family-name"
                      required
                    />
                    <label htmlFor="lastName">Last Name</label>
                    {validations.lastName && formData.lastName ? (
                      <FaCheck className="valid-icon" />
                    ) : null}
                  </div>
                </div>
              </div>

              <div className="form-group">
                <div
                  className={`floating-input ${
                    focused.address || formData.address ? "has-value" : ""
                  } ${validations.address ? "is-valid" : ""}`}
                >
                  <input
                    type="text"
                    id="address"
                    name="address"
                    value={formData.address}
                    onChange={handleFormChange}
                    onFocus={() => handleFocus("address")}
                    onBlur={() => handleBlur("address")}
                    autoComplete="street-address"
                    required
                  />
                  <label htmlFor="address">Street Address</label>
                  {validations.address && formData.address ? (
                    <FaCheck className="valid-icon" />
                  ) : null}
                </div>
              </div>

              <div className="form-group">
                <div
                  className={`floating-input ${
                    focused.apartment || formData.apartment ? "has-value" : ""
                  }`}
                >
                  <input
                    type="text"
                    id="apartment"
                    name="apartment"
                    value={formData.apartment}
                    onChange={handleFormChange}
                    onFocus={() => handleFocus("apartment")}
                    onBlur={() => handleBlur("apartment")}
                    autoComplete="address-line2"
                  />
                  <label htmlFor="apartment">
                    Apartment, Suite, etc. (Optional)
                  </label>
                </div>
              </div>

              <div className="form-row three-columns">
                <div className="form-group">
                  <div
                    className={`floating-input ${
                      focused.city || formData.city ? "has-value" : ""
                    } ${validations.city ? "is-valid" : ""}`}
                  >
                    <input
                      type="text"
                      id="city"
                      name="city"
                      value={formData.city}
                      onChange={handleFormChange}
                      onFocus={() => handleFocus("city")}
                      onBlur={() => handleBlur("city")}
                      autoComplete="address-level2"
                      required
                    />
                    <label htmlFor="city">City</label>
                    {validations.city && formData.city ? (
                      <FaCheck className="valid-icon" />
                    ) : null}
                  </div>
                </div>
                <div className="form-group">
                  <div
                    className={`floating-input ${
                      focused.state || formData.state ? "has-value" : ""
                    } ${validations.state ? "is-valid" : ""}`}
                  >
                    <input
                      type="text"
                      id="state"
                      name="state"
                      value={formData.state}
                      onChange={handleFormChange}
                      onFocus={() => handleFocus("state")}
                      onBlur={() => handleBlur("state")}
                      autoComplete="address-level1"
                      required
                    />
                    <label htmlFor="state">State</label>
                    {validations.state && formData.state ? (
                      <FaCheck className="valid-icon" />
                    ) : null}
                  </div>
                </div>
                <div className="form-group">
                  <div
                    className={`floating-input ${
                      focused.zipCode || formData.zipCode ? "has-value" : ""
                    } ${validations.zipCode ? "is-valid" : ""}`}
                  >
                    <input
                      type="text"
                      id="zipCode"
                      name="zipCode"
                      value={formData.zipCode}
                      onChange={(e) =>
                        setFormData((prev) => ({
                          ...prev,
                          zipCode: e.target.value.replace(/\D/g, "").slice(0, 6),
                        }))
                      }
                      onFocus={() => handleFocus("zipCode")}
                      onBlur={() => handleBlur("zipCode")}
                      inputMode="numeric"
                      autoComplete="postal-code"
                      maxLength={6}
                      required
                    />
                    <label htmlFor="zipCode">PIN Code</label>
                    {validations.zipCode && formData.zipCode ? (
                      <FaCheck className="valid-icon" />
                    ) : null}
                  </div>
                </div>
              </div>

              <div className="form-group">
                <div
                  className={`floating-input ${
                    focused.phone || formData.phone ? "has-value" : ""
                  } ${validations.phone ? "is-valid" : ""}`}
                >
                  <input
                    type="tel"
                    id="phone"
                    name="phone"
                    value={formData.phone}
                    onChange={handleFormChange}
                    onFocus={() => handleFocus("phone")}
                    onBlur={() => handleBlur("phone")}
                    inputMode="numeric"
                    autoComplete="tel-national"
                    maxLength={10}
                    required
                  />
                  <label htmlFor="phone">Phone Number without +91</label>
                  {validations.phone && formData.phone ? (
                    <FaCheck className="valid-icon" />
                  ) : null}
                </div>
              </div>

              <div className="step-actions">
                <Link to="/cart" className="prev-step-btn">
                  <FaArrowRight className="flip-icon" />
                  Back to Bag
                </Link>
                <button
                  type="button"
                  className="next-step-btn"
                  onClick={nextStep}
                  disabled={!isStepValid(1)}
                >
                  Continue to Delivery <FaArrowRight />
                </button>
              </div>
            </div>
          )}

          {activeStep === 2 && (
            <div className="checkout-step delivery-step">
              <div className="step-header">
                <h2>Delivery Options</h2>
                <span className="step-hint">Choose a delivery speed</span>
              </div>

              <div className="delivery-options" role="radiogroup">
                <label
                  className={`delivery-option ${
                    deliverySpeed === "Standard" ? "selected" : ""
                  }`}
                >
                  <input
                    type="radio"
                    name="deliverySpeed"
                    value="Standard"
                    checked={deliverySpeed === "Standard"}
                    onChange={() => setDeliverySpeed("Standard")}
                  />
                  <span className="radio-circle" aria-hidden="true" />
                  <span className="delivery-option-content">
                    <span className="delivery-icon-container">
                      <FaTruck className="delivery-icon" />
                    </span>
                    <span className="delivery-info">
                      <span className="delivery-info-title">
                        Standard Delivery
                      </span>
                      <span className="delivery-info-desc">
                        Arrives in 5-7 business days
                      </span>
                      <span className="delivery-estimate">
                        Estimated delivery:{" "}
                        {(() => {
                          const date = new Date();
                          date.setDate(date.getDate() + 5);
                          return date.toLocaleDateString("en-IN", {
                            weekday: "short",
                            month: "short",
                            day: "numeric",
                          });
                        })()}
                      </span>
                    </span>
                    <span className="delivery-price">
                      {formatCurrency(deliveryFees.Standard)}
                    </span>
                  </span>
                </label>

                <label
                  className={`delivery-option ${
                    deliverySpeed === "Express" ? "selected" : ""
                  }`}
                >
                  <input
                    type="radio"
                    name="deliverySpeed"
                    value="Express"
                    checked={deliverySpeed === "Express"}
                    onChange={() => setDeliverySpeed("Express")}
                  />
                  <span className="radio-circle" aria-hidden="true" />
                  <span className="delivery-option-content">
                    <span className="delivery-icon-container">
                      <FaShippingFast className="delivery-icon" />
                    </span>
                    <span className="delivery-info">
                      <span className="delivery-info-title">
                        Express Delivery
                      </span>
                      <span className="delivery-info-desc">
                        Arrives in 2-3 business days
                      </span>
                      <span className="delivery-estimate">
                        Estimated delivery:{" "}
                        {(() => {
                          const date = new Date();
                          date.setDate(date.getDate() + 2);
                          return date.toLocaleDateString("en-IN", {
                            weekday: "short",
                            month: "short",
                            day: "numeric",
                          });
                        })()}
                      </span>
                    </span>
                    <span className="delivery-price">
                      {formatCurrency(deliveryFees.Express)}
                    </span>
                  </span>
                </label>
              </div>

              <div className="step-actions">
                <button type="button" className="prev-step-btn" onClick={prevStep}>
                  Back
                </button>
                <button type="button" className="next-step-btn" onClick={nextStep}>
                  Continue to Payment <FaArrowRight />
                </button>
              </div>
            </div>
          )}

          {activeStep === 3 && (
            <div className="checkout-step payment-step">
              <div className="step-header">
                <h2>Payment Method</h2>
                <span className="step-hint">
                  Pay securely, your details are encrypted
                </span>
              </div>

              <div className="payment-options" role="radiogroup">
                <label
                  className={`payment-option ${
                    paymentMethod === "online" ? "selected" : ""
                  }`}
                >
                  <input
                    type="radio"
                    name="paymentMethod"
                    disabled={!razorpayKey}
                    value="online"
                    checked={paymentMethod === "online"}
                    onChange={() => setPaymentMethod("online")}
                  />
                  <span className="radio-circle" aria-hidden="true" />
                  <span className="payment-option-content">
                    <span className="payment-icon-container">
                      <FaCreditCard className="payment-icon" />
                    </span>
                    <span className="payment-info">
                      <span className="payment-info-title">Pay Online</span>
                      <span className="payment-info-desc">
                        {razorpayKey ? "Card, netbanking or UPI via Razorpay" : "Online payments are currently unavailable"}
                      </span>
                    </span>
                  </span>
                </label>

                <label
                  className={`payment-option ${
                    paymentMethod === "cod" ? "selected" : ""
                  }`}
                >
                  <input
                    type="radio"
                    name="paymentMethod"
                    value="cod"
                    checked={paymentMethod === "cod"}
                    onChange={() => setPaymentMethod("cod")}
                  />
                  <span className="radio-circle" aria-hidden="true" />
                  <span className="payment-option-content">
                    <span className="payment-icon-container">
                      <FaMoneyBillWave className="payment-icon" />
                    </span>
                    <span className="payment-info">
                      <span className="payment-info-title">
                        Cash on Delivery
                      </span>
                      <span className="payment-info-desc">
                        Pay in cash when your order arrives
                      </span>
                    </span>
                  </span>
                </label>
              </div>

              {paymentMethod === "online" ? (
                <div className="payment-note">
                  You'll be redirected to Razorpay's secure payment gateway
                  after placing your order.
                </div>
              ) : (
                <div className="payment-note">
                  Please keep the exact amount ready at the time of delivery.
                </div>
              )}

              <div className="step-actions">
                <button type="button" className="prev-step-btn" onClick={prevStep}>
                  Back
                </button>
                <button
                  type="button"
                  className="place-order-btn"
                  onClick={handlePlaceOrder}
                  disabled={isPlacingOrder}
                >
                  {isPlacingOrder ? "Placing Order..." : "Place Order"}{" "}
                  <FaLock />
                </button>
              </div>
            </div>
          )}
        </div>

        <div
          className="checkout-sidebar"
          data-aos="fade-up"
          data-aos-delay={100 + 8 * 50}
        >
          <div className="order-summary">
            <h2 className="summary-title">Order Summary</h2>

            <div className="checkout-cart-items">
              {productsToOrder.map((item) => (
                <div className="checkout-cart-item" key={item._id}>
                  <div className="item-image">
                    <img
                      src={getItemImage(item)}
                      alt={item.name}
                      loading="lazy"
                    />
                    {item.discount ? (
                      <span className="item-discount-badge">
                        -{item.discount}%
                      </span>
                    ) : null}
                    <span className="item-qty-badge">{item.quantity}</span>
                  </div>
                  <div className="item-details">
                    <h3 className="item-name">{item.name}</h3>
                    <div className="item-meta">
                      <span className="item-meta-row">
                        <span className="item-meta-label">Color</span>
                        <span className="item-meta-value">
                          {item.color || "—"}
                          <span
                            className="order-item-color-circle"
                            style={{
                              backgroundColor: item.color || "transparent",
                            }}
                          ></span>
                        </span>
                      </span>
                      <span className="item-meta-row">
                        <span className="item-meta-label">Size</span>
                        <span className="item-meta-value">{item.size || "—"}</span>
                      </span>
                    </div>
                  </div>
                  <div className="item-price-block">
                    <span className="item-price">
                      {formatCurrency(
                        Math.floor(
                          (item.discount
                            ? item.price - (item.price * item.discount) / 100
                            : item.price) * (item.quantity || 0)
                        )
                      )}
                    </span>
                    {item.discount ? (
                      <span className="item-original-price">
                        {formatCurrency(
                          Math.floor(item.price * (item.quantity || 0))
                        )}
                      </span>
                    ) : null}
                  </div>
                </div>
              ))}
            </div>

            <div className="promo-code">
              {promoApplied && appliedPromo ? (
                <div className="promo-applied">
                  <FaCheck className="promo-check" />
                  <span className="promo-applied-text">
                    Promo code "{appliedPromo.code}" applied
                  </span>
                  <button
                    type="button"
                    className="promo-remove"
                    onClick={handleRemovePromo}
                    aria-label="Remove promo code"
                  >
                    Remove
                  </button>
                </div>
              ) : (
                <div className="promo-input">
                  <input
                    type="text"
                    placeholder="Promo code"
                    aria-label="Promo code"
                    value={promoCode}
                    onChange={(e) => setPromoCode(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === "Enter") {
                        e.preventDefault();
                        handlePromoCode();
                      }
                    }}
                  />
                  <button
                    type="button"
                    onClick={handlePromoCode}
                    disabled={!promoCode.trim() || isPromoChecking}
                  >
                    {isPromoChecking ? "Checking" : "Apply"}
                  </button>
                </div>
              )}
            </div>

            <div className="summary-calculations">
              <div className="summary-row">
                <span>Subtotal</span>
                <span>{formatCurrency(Math.floor(safeSubtotal))}</span>
              </div>

              {discount > 0 && (
                <div className="summary-row discount">
                  <span>
                    Discount
                    {appliedPromo?.type === "Percentage"
                      ? ` (${appliedPromo.value}%)`
                      : ""}
                  </span>
                  <span>-{formatCurrency(Math.floor(discount))}</span>
                </div>
              )}

              <div className="summary-row">
                <span>Shipping</span>
                <span>{formatCurrency(Math.floor(shipping))}</span>
              </div>

              <div className="summary-row total">
                <span>Total</span>
                <span>{formatCurrency(Math.floor(total))}</span>
              </div>
            </div>

            <div className="secure-checkout-badge">
              <FaLock />
              <span>Secure Checkout</span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default Checkout;
