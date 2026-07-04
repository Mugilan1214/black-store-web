"use client";

import { useEffect, useState } from "react";
import { useParams } from "next/navigation";
import { supabase } from "@/lib/supabase";

interface Post {
  id: string;
  user_id: string;
  title: string;
  description: string;
  budget: number;
  status: string;
}

interface Offer {
  id: string;
  seller_id: string;
  price: number;
  message: string;
  status: string;
  created_at: string;
}

export default function PostDetailsPage() {
  const params = useParams();

  const [post, setPost] = useState<Post | null>(null);
  const [offers, setOffers] = useState<Offer[]>([]);
  const [currentUserId, setCurrentUserId] = useState("");

  const [price, setPrice] = useState("");
  const [message, setMessage] = useState("");

  const [submitting, setSubmitting] = useState(false);
  const [accepting, setAccepting] = useState<string | null>(null);

  useEffect(() => {
    if (params?.id) {
      fetchCurrentUser();
      fetchPost();
      fetchOffers();
    }
  }, [params]);

  const fetchCurrentUser = async () => {
    const {
      data: { user },
    } = await supabase.auth.getUser();

    if (user) {
      setCurrentUserId(user.id);
    }
  };

  const fetchPost = async () => {
    const { data, error } = await supabase
      .from("posts")
      .select("*")
      .eq("id", params.id)
      .single();

    if (!error) {
      setPost(data);
    }
  };

  const fetchOffers = async () => {
    const { data, error } = await supabase
      .from("offers")
      .select("*")
      .eq("post_id", params.id)
      .order("created_at", { ascending: false });

    if (!error) {
      setOffers(data || []);
    }
  };

  // =========================
  // SUBMIT OFFER
  // =========================

  const handleSubmitOffer = async () => {
    const {
      data: { user },
    } = await supabase.auth.getUser();

    if (!user) {
      alert("Please login");
      return;
    }

    if (post?.user_id === user.id) {
      alert("You cannot submit offer to your own post");
      return;
    }

    if (post?.status === "closed") {
      alert("This deal is already closed");
      return;
    }

    setSubmitting(true);

    const { error } = await supabase.from("offers").insert([
      {
        post_id: params.id,
        seller_id: user.id,
        price: Number(price),
        message,
        status: "pending",
      },
    ]);

    if (error) {
      alert(error.message);
    } else {

      // 🔔 Notification for buyer
      await supabase.from("notifications").insert([
        {
          user_id: post?.user_id,
          title: "New Offer Received",
          message: `You received a new offer for ${post?.title}`,
          type: "offer",
          read: false,
        },
      ]);

      setPrice("");
      setMessage("");

      fetchOffers();
    }

    setSubmitting(false);
  };

  // =========================
  // ACCEPT OFFER
  // =========================

  const handleAcceptOffer = async (offerId: string) => {
    if (post?.user_id !== currentUserId) {
      alert("Only buyer can accept offers");
      return;
    }

    if (post?.status === "closed") {
      alert("Deal already closed");
      return;
    }

    setAccepting(offerId);

    // ACCEPT selected offer
    const { error: acceptError } = await supabase
      .from("offers")
      .update({
        status: "accepted",
      })
      .eq("id", offerId);

    if (acceptError) {
      alert(acceptError.message);
      setAccepting(null);
      return;
    }

    // REJECT other offers
    await supabase
      .from("offers")
      .update({
        status: "rejected",
      })
      .eq("post_id", params.id)
      .neq("id", offerId);

    // CLOSE POST
    await supabase
      .from("posts")
      .update({
        status: "closed",
      })
      .eq("id", params.id);

    const acceptedOffer = offers.find(
      (offer) => offer.id === offerId
    );

    // 🔔 accepted notification
    if (acceptedOffer) {
      await supabase.from("notifications").insert([
        {
          user_id: acceptedOffer.seller_id,
          title: "Offer Accepted",
          message: `Your offer for ${post?.title} was accepted`,
          type: "accepted",
          read: false,
        },
      ]);
    }

    // 🔔 rejected notifications
    const rejectedOffers = offers.filter(
      (offer) => offer.id !== offerId
    );

    for (const rejectedOffer of rejectedOffers) {
      await supabase.from("notifications").insert([
        {
          user_id: rejectedOffer.seller_id,
          title: "Offer Rejected",
          message: `Your offer for ${post?.title} was rejected`,
          type: "rejected",
          read: false,
        },
      ]);
    }

    await fetchPost();
    await fetchOffers();

    setAccepting(null);

    alert("Offer accepted successfully");
  };

  const isOwner = post?.user_id === currentUserId;
  const isClosed = post?.status === "closed";

  if (!post) {
    return (
      <main className="min-h-screen bg-black text-white flex items-center justify-center">
        Loading...
      </main>
    );
  }

  return (
    <main className="min-h-screen bg-black text-white p-10">
      <div className="max-w-5xl mx-auto">

        {/* POST CARD */}

        <div className="bg-zinc-900 border border-zinc-800 rounded-3xl p-10 mb-10">

          <div className="flex items-center justify-between mb-5">

            <span
              className={`px-4 py-2 rounded-full text-sm font-bold uppercase ${
                isClosed
                  ? "bg-red-500/20 text-red-400"
                  : "bg-green-500/20 text-green-400"
              }`}
            >
              {post.status}
            </span>

            <span className="text-zinc-500 text-sm">
              #{post.id.slice(0, 8)}
            </span>

          </div>

          <h1 className="text-5xl font-bold mb-5">
            {post.title}
          </h1>

          <p className="text-zinc-400 text-lg mb-10">
            {post.description}
          </p>

          <div className="text-5xl font-bold text-green-400 mb-10">
            ₹ {post.budget.toLocaleString("en-IN")}
          </div>

          {/* OFFER FORM */}

          {!isOwner && !isClosed && (

            <div className="space-y-5">

              <input
                type="number"
                placeholder="Your offer price"
                value={price}
                onChange={(e) => setPrice(e.target.value)}
                className="w-full bg-black border border-zinc-700 p-4 rounded-xl outline-none"
              />

              <textarea
                placeholder="Offer message..."
                value={message}
                onChange={(e) => setMessage(e.target.value)}
                className="w-full bg-black border border-zinc-700 p-4 rounded-xl outline-none h-40"
              />

              <button
                onClick={handleSubmitOffer}
                disabled={submitting}
                className="w-full bg-green-500 hover:bg-green-400 text-black font-bold py-4 rounded-xl transition"
              >
                {submitting
                  ? "SUBMITTING..."
                  : "SUBMIT OFFER"}
              </button>

            </div>

          )}

          {isClosed && (
            <div className="bg-red-500/10 border border-red-500/20 text-red-400 p-5 rounded-2xl mt-6">
              Deal Closed
            </div>
          )}

        </div>

        {/* OFFERS */}

        <div>

          <div className="flex justify-between items-center mb-6">
            <h2 className="text-4xl font-bold">
              Submitted Offers
            </h2>

            <span className="text-zinc-500">
              {offers.length} offers
            </span>
          </div>

          {offers.length === 0 ? (

            <div className="bg-zinc-900 border border-zinc-800 rounded-3xl p-10 text-center text-zinc-500">
              No offers yet
            </div>

          ) : (

            <div className="space-y-6">

              {offers.map((offer) => (

                <div
                  key={offer.id}
                  className="bg-zinc-900 border border-zinc-800 rounded-3xl p-8"
                >

                  <div className="flex justify-between items-center mb-5">

                    <div>
                      <p className="text-zinc-500 text-sm mb-2">
                        Offer Price
                      </p>

                      <h3 className="text-4xl font-bold text-green-400">
                        ₹ {offer.price.toLocaleString("en-IN")}
                      </h3>
                    </div>

                    <span
                      className={`px-5 py-2 rounded-full text-sm uppercase font-bold ${
                        offer.status === "accepted"
                          ? "bg-green-500/20 text-green-400"
                          : offer.status === "rejected"
                          ? "bg-red-500/20 text-red-400"
                          : "bg-yellow-500/20 text-yellow-400"
                      }`}
                    >
                      {offer.status}
                    </span>

                  </div>

                  <p className="text-zinc-300 mb-6">
                    {offer.message}
                  </p>

                  <p className="text-zinc-500 text-sm mb-6">
                    {new Date(
                      offer.created_at
                    ).toLocaleString("en-IN")}
                  </p>

                  {/* ACCEPT BUTTON */}

                  {!isClosed &&
                    isOwner &&
                    offer.status === "pending" && (

                      <button
                        onClick={() =>
                          handleAcceptOffer(offer.id)
                        }
                        disabled={accepting === offer.id}
                        className="w-full bg-green-500 hover:bg-green-400 text-black font-bold py-4 rounded-xl transition"
                      >
                        {accepting === offer.id
                          ? "ACCEPTING..."
                          : "ACCEPT OFFER"}
                      </button>

                    )}

                </div>

              ))}

            </div>

          )}

        </div>

      </div>
    </main>
  );
}