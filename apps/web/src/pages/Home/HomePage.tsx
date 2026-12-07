
import {
  Activity,
  ArrowRight,
  HeartPulse,
  MapPin,
  MessageCircle,
  Phone,
} from "lucide-react";

import {clinicConfig} from "../../config/clinic";

const treatments = [
  {
    icon: Activity,
    title: "Pain Management",
    description:
      "Physiotherapy support for pain and movement-related concerns.",
  },
  {
    icon: HeartPulse,
    title: "Rehabilitation",
    description:
      "Individualized rehabilitation to support functional recovery.",
  },
  {
    icon: Activity,
    title: "Sports Physiotherapy",
    description:
      "Rehabilitation and movement support for sports-related injuries.",
  },
  {
    icon: HeartPulse,
    title: "Mobility & Exercise",
    description:
      "Exercise-based support to improve mobility and physical function.",
  },
];

function HomePage() {
  const whatsappUrl =
    `https://wa.me/${clinicConfig.contact.whatsapp}`;

  return (
    <main className="min-h-screen bg-white">

      {/* Navigation */}
      <header className="sticky top-0 z-50 border-b bg-white">
        <nav className="mx-auto flex max-w-7xl items-center justify-between px-6 py-4">

          <a href="/" className="flex items-center gap-3">
            <img
              src="/assets/clinic-logo.webp"
              alt="Sri Narayana Physiotherapy Clinic"
              className="h-14 w-auto object-contain"
            />
          </a>

          <div className="hidden items-center gap-8 text-sm font-medium md:flex">
            <a href="#home">Home</a>
            <a href="#about">About</a>
            <a href="#treatments">Treatments</a>
            <a href="#contact">Contact</a>
          </div>

          <a
            href="/book-appointment"
            className="rounded-lg bg-[#E30613] px-5 py-3 text-sm font-semibold text-white hover:bg-red-700"
          >
            Book Appointment
          </a>
        </nav>
      </header>

      {/* Hero */}
      <section
        id="home"
        className="bg-[#F7F7F8] px-6 py-24"
      >
        <div className="mx-auto grid max-w-7xl items-center gap-12 md:grid-cols-2">

          <div>
            <span className="mb-6 inline-block rounded-full bg-red-100 px-4 py-2 text-sm font-semibold text-red-700">
              Sri Narayana Physiotherapy Clinic
            </span>

            <h1 className="text-4xl font-bold leading-tight tracking-tight md:text-6xl">
              Move Better.
              <span className="block text-[#E30613]">
                Live Better.
              </span>
            </h1>

            <p className="mt-6 max-w-lg text-lg leading-8 text-gray-600">
              Personalized physiotherapy care to support
              better movement, mobility and recovery.
            </p>

            <div className="mt-8 flex flex-wrap gap-4">

              <a
                href="/book-appointment"
                className="flex items-center gap-2 rounded-lg bg-[#E30613] px-6 py-4 font-semibold text-white"
              >
                Book an Appointment
                <ArrowRight size={18} />
              </a>

              <a
                href={whatsappUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="flex items-center gap-2 rounded-lg border border-gray-300 bg-white px-6 py-4 font-semibold"
              >
                <MessageCircle size={18} />
                WhatsApp Us
              </a>

            </div>

            <div className="mt-8 flex items-center gap-2 text-sm text-gray-600">
              <MapPin size={18} className="text-[#E30613]" />
              Sothupakkam, Tamil Nadu
            </div>
          </div>

          <div className="flex min-h-[350px] items-center justify-center rounded-3xl bg-gradient-to-br from-red-100 to-gray-200 p-10">
            <div className="text-center">
              <HeartPulse
                size={100}
                className="mx-auto text-[#E30613]"
              />
              <h2 className="mt-6 text-2xl font-bold">
                Your Movement Matters
              </h2>
              <p className="mt-2 text-gray-600">
                Care. Movement. Recovery.
              </p>
            </div>
          </div>

        </div>
      </section>

      {/* Treatments */}
      <section id="treatments" className="px-6 py-24">
        <div className="mx-auto max-w-7xl">

          <div className="mb-12 text-center">
            <p className="font-semibold uppercase tracking-widest text-[#E30613]">
              Our Services
            </p>

            <h2 className="mt-3 text-3xl font-bold md:text-4xl">
              Physiotherapy Services
            </h2>

            <p className="mx-auto mt-4 max-w-xl text-gray-600">
              Explore our physiotherapy service categories.
              Specific treatments can be confirmed with our clinic.
            </p>
          </div>

          <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
            {treatments.map((item) => {
              const Icon = item.icon;

              return (
                <article
                  key={item.title}
                  className="rounded-2xl border border-gray-200 p-7 transition hover:-translate-y-1 hover:shadow-lg"
                >
                  <div className="mb-6 inline-flex rounded-xl bg-red-50 p-4">
                    <Icon
                      size={30}
                      className="text-[#E30613]"
                    />
                  </div>

                  <h3 className="text-xl font-bold">
                    {item.title}
                  </h3>

                  <p className="mt-3 text-sm leading-7 text-gray-600">
                    {item.description}
                  </p>
                </article>
              );
            })}
          </div>

        </div>
      </section>

      {/* About */}
      <section id="about" className="bg-[#111111] px-6 py-24 text-white">
        <div className="mx-auto max-w-5xl text-center">

          <p className="font-semibold uppercase tracking-widest text-red-500">
            About Our Clinic
          </p>

          <h2 className="mt-4 text-3xl font-bold md:text-4xl">
            Supporting Your Journey Towards Better Movement
          </h2>

          <p className="mx-auto mt-6 max-w-3xl leading-8 text-gray-300">
            Sri Narayana Physiotherapy Clinic provides
            physiotherapy services in Sothupakkam.
            Contact our clinic to learn more about our
            services and appointment availability.
          </p>

        </div>
      </section>

      {/* Contact */}
      <section id="contact" className="px-6 py-24">
        <div className="mx-auto max-w-5xl rounded-3xl bg-red-50 p-10 text-center md:p-16">

          <h2 className="text-3xl font-bold">
            Ready to Book an Appointment?
          </h2>

          <p className="mt-4 text-gray-600">
            Contact Sri Narayana Physiotherapy Clinic.
          </p>

          <div className="mt-8 flex flex-wrap justify-center gap-4">

            <a
              href={whatsappUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="flex items-center gap-2 rounded-lg bg-[#E30613] px-6 py-4 font-semibold text-white"
            >
              <MessageCircle size={18} />
              WhatsApp
            </a>

            <a
              href={`tel:${clinicConfig.contact.phone}`}
              className="flex items-center gap-2 rounded-lg bg-black px-6 py-4 font-semibold text-white"
            >
              <Phone size={18} />
              Call Clinic
            </a>

          </div>

          <div className="mt-8 flex items-center justify-center gap-2 text-sm text-gray-600">
            <MapPin size={17} />
            Sothupakkam, Tamil Nadu
          </div>

        </div>
      </section>

      {/* Footer */}
      <footer className="bg-black px-6 py-8 text-center text-sm text-gray-400">
        © {new Date().getFullYear()} Sri Narayana Physiotherapy Clinic.
        All rights reserved.
      </footer>

    </main>
  );
}

export default HomePage;
