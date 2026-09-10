"use client";

import { useState } from "react";
import Image from "next/image";
import { ArrowLeft, ArrowRight, Sparkles, Star } from "lucide-react";

const reviews = [
  {
    id: 1,
    title: "Exceptional Quality!",
    quote:
      "The team was knowledgeable, courteous, and completed our home building on time and within our exact fixed budget.",
    author: "Abhinav Sharma",
    location: "Patna Residence",
    rating: 5,
    image: "/images/luxury_courtyard_twilight.webp",
    avatar: "/images/luxury_courtyard_twilight.webp",
  },
  {
    id: 2,
    title: "Flawless Execution!",
    quote:
      "Every detail from Vastu spatial planning to structural soil calculations was executed with complete precision.",
    author: "Dr. Rajesh Verma",
    location: "Ranchi Villa",
    rating: 5,
    image: "/images/luxury_villa_landscape.webp",
    avatar: "/images/luxury_villa_landscape.webp",
  },
  {
    id: 3,
    title: "Radical Visibility!",
    quote:
      "Being able to monitor daily site progress and 24/7 live camera streaming gave us absolute peace of mind.",
    author: "Priya Malhotra",
    location: "Lucknow Estate",
    rating: 5,
    image: "/images/luxury_facade_golden_hour.webp",
    avatar: "/images/luxury_facade_golden_hour.webp",
  },
  {
    id: 4,
    title: "Zero Cost Overruns!",
    quote:
      "The fixed BOQ contract was followed to the rupee. No surprise charges, zero delays, and complete financial clarity.",
    author: "Amitabh Roy",
    location: "Bhopal Residence",
    rating: 5,
    image: "/images/luxury_pool_sunset.webp",
    avatar: "/images/luxury_pool_sunset.webp",
  },
  {
    id: 5,
    title: "World-Class Standards!",
    quote:
      "Strict 150+ quality audit checkpoints before every milestone payment approval. A truly dependable team.",
    author: "Col. S. K. Sengupta",
    location: "Patna Bungalow",
    rating: 5,
    image: "/images/modern_homebuilding_future.webp",
    avatar: "/images/modern_homebuilding_future.webp",
  },
];

export default function ReviewsSlider() {
  const [startIndex, setStartIndex] = useState(0);

  const handlePrev = () => {
    setStartIndex((prev) => (prev === 0 ? reviews.length - 1 : prev - 1));
  };

  const handleNext = () => {
    setStartIndex((prev) => (prev + 1) % reviews.length);
  };

  // Get 3 visible reviews starting from startIndex
  const visibleReviews = [
    reviews[startIndex],
    reviews[(startIndex + 1) % reviews.length],
    reviews[(startIndex + 2) % reviews.length],
  ];

  return (
    <section className="lux-ref-reviews-section">
      <div className="lux-ref-reviews-container">
        {/* Header Title */}
        <div className="lux-ref-reviews-header">
          <h2>
            What Our <span className="lux-ref-title-accent">Homeowners</span> Are Saying
          </h2>
        </div>

        {/* 3-Card Staggered Carousel Grid */}
        <div className="lux-ref-cards-grid">
          {visibleReviews.map((review, idx) => (
            <div
              key={`${review.id}-${idx}`}
              className={`lux-ref-card !rounded-none !pt-0 !px-0 !overflow-hidden flex flex-col ${idx === 1 ? "is-staggered-middle" : ""}`}
              style={{ borderRadius: '0px', padding: '0px', paddingBottom: '24px' }}
            >
              <div className="lux-ref-card-img-frame relative !rounded-none w-full" style={{ borderRadius: '0px', overflow: 'hidden', margin: '0px' }}>
                <Image
                  src={review.image}
                  alt={review.title}
                  fill
                  sizes="(max-width: 768px) 100vw, 360px"
                  className="!rounded-none w-full object-cover"
                  style={{ borderRadius: '0px' }}
                />
              </div>

              <div className="lux-ref-card-body" style={{ padding: '24px 24px 0px 24px' }}>
                <h3>{review.title}</h3>
                <p>&ldquo;{review.quote}&rdquo;</p>

                <div className="lux-ref-author-footer">
                  <div className="lux-ref-avatar-img relative">
                    <Image
                      src={review.avatar}
                      alt={review.author}
                      width={44}
                      height={44}
                      className="h-full w-full object-cover"
                    />
                  </div>
                  <div className="lux-ref-author-info">
                    <strong>{review.author}</strong>
                    <div className="lux-ref-stars">
                      {[...Array(review.rating)].map((_, i) => (
                        <Star key={i} size={13} className="lux-star-gold" fill="#c9a24d" />
                      ))}
                    </div>
                  </div>
                </div>
              </div>
            </div>
          ))}
        </div>

        {/* Center Bottom Arrow Controls */}
        <div className="lux-ref-bottom-controls">
          <button
            type="button"
            onClick={handlePrev}
            aria-label="Previous testimonials"
            className="lux-ref-circle-btn"
          >
            <ArrowLeft size={18} />
          </button>
          <button
            type="button"
            onClick={handleNext}
            aria-label="Next testimonials"
            className="lux-ref-circle-btn"
          >
            <ArrowRight size={18} />
          </button>
        </div>
      </div>
    </section>
  );
}
