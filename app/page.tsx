
import RaceCategories from "./components/RaceCategories";

export default function Home() {
  return (
    <main className="min-h-screen bg-white text-gray-900">

      {/* Navigation */}
      <nav className="sticky top-0 z-50 border-b bg-white/95 backdrop-blur">
        <div className="mx-auto flex max-w-7xl items-center justify-between px-6 py-4">

          <div>
            <h1 className="text-xl font-extrabold tracking-wide text-blue-800">
              SIVAKASI MARATHON
            </h1>
            <p className="text-xs font-semibold tracking-widest text-gray-500">
              YMCA & CSI ST. PETER'S CHURCH
            </p>
          </div>

          <div className="hidden items-center gap-7 font-medium md:flex">
            <a href="#home" className="hover:text-blue-700">Home</a>
            <a href="#about" className="hover:text-blue-700">About</a>
            <a href="#categories" className="hover:text-blue-700">Categories</a>
            <a href="#venue" className="hover:text-blue-700">Venue</a>
            <a
              href="/admin/dashboard"
              className="text-gray-500 hover:text-blue-700"
            >
              Admin
            </a>
          </div>

          <div className="flex items-center gap-3">
  <a
    href="/school-admin/login"
    className="hidden rounded-full border-2 border-blue-700 px-5 py-2.5 font-bold text-blue-800 transition hover:bg-blue-50 sm:inline-block"
  >
    School Registration
  </a>

  <a
    href="/register"
    className="rounded-full bg-orange-500 px-5 py-2.5 font-bold text-white shadow hover:bg-orange-600"
  >
    Register Now
  </a>
</div>
        </div>
      </nav>

      {/* Hero Section */}
      <section
        id="home"
        className="relative overflow-hidden bg-gradient-to-br from-blue-950 via-blue-800 to-cyan-700 px-6 py-24 text-white"
      >
        <div className="absolute -right-24 -top-24 h-80 w-80 rounded-full bg-white/10 blur-3xl" />
        <div className="absolute -bottom-32 -left-20 h-96 w-96 rounded-full bg-orange-400/20 blur-3xl" />

        <div className="relative mx-auto max-w-7xl text-center">

          <p className="mb-5 inline-block rounded-full border border-white/30 bg-white/10 px-5 py-2 text-sm font-semibold tracking-widest">
            YMCA, SIVAKASI & CSI ST. PETER'S CHURCH
          </p>

          <h2 className="text-5xl font-black leading-tight tracking-tight md:text-7xl">
            MARATHON
            <span className="mt-2 block text-orange-400">2027</span>
          </h2>

          <p className="mt-6 text-xl font-semibold md:text-3xl">
            Run for Fitness. Run for Life.
          </p>

          <p className="mx-auto mt-5 max-w-2xl text-base leading-7 text-blue-100 md:text-lg">
            Come together, challenge yourself and celebrate the spirit of
            fitness at the Sivakasi Marathon 2027.
          </p>

          <div className="mx-auto mt-10 grid max-w-3xl gap-4 sm:grid-cols-3">

            <div className="rounded-2xl border border-white/20 bg-white/10 p-5 backdrop-blur">
              <p className="text-sm text-blue-100">EVENT DATE</p>
              <p className="mt-2 text-xl font-bold">09 January 2027</p>
            </div>

            <div className="rounded-2xl border border-white/20 bg-white/10 p-5 backdrop-blur">
              <p className="text-sm text-blue-100">REPORTING TIME</p>
              <p className="mt-2 text-xl font-bold">5:30 AM</p>
            </div>

            <div className="rounded-2xl border border-white/20 bg-white/10 p-5 backdrop-blur">
              <p className="text-sm text-blue-100">LOCATION</p>
              <p className="mt-2 text-xl font-bold">Satchiyapuram</p>
            </div>

          </div>

          <a
            href="/register"
            className="mt-10 inline-block rounded-full bg-orange-500 px-10 py-4 text-lg font-extrabold text-white shadow-xl transition hover:scale-105 hover:bg-orange-600"
          >
            JOIN THE MARATHON →
          </a>

        </div>
      </section>

      {/* About Section */}
      <section id="about" className="px-6 py-20">
        <div className="mx-auto grid max-w-7xl items-center gap-12 md:grid-cols-2">

          <div>
            <p className="font-bold uppercase tracking-widest text-orange-500">
              About the Event
            </p>

            <h2 className="mt-3 text-3xl font-extrabold leading-tight md:text-4xl">
              Every Step Makes You Stronger!
            </h2>

            <p className="mt-6 leading-8 text-gray-600">
              YMCA, Sivakasi and CSI St. Peter's Church, Sivakasi,
              jointly organise the Sivakasi Marathon 2027 to encourage
              fitness, health, unity and community participation.
            </p>

            <p className="mt-4 leading-8 text-gray-600">
              Whether you are a school student or an adult, take the
              opportunity to challenge yourself and be part of this
              exciting sporting event.
            </p>

            <div className="mt-7 rounded-xl border-l-4 border-orange-500 bg-orange-50 p-5">
              <p className="font-bold text-gray-900">
                Eligibility
              </p>
              <p className="mt-1 text-gray-600">
                Participants from Sivakasi only.
              </p>
            </div>
          </div>

          <div className="rounded-3xl bg-gradient-to-br from-orange-100 to-blue-100 p-10 text-center">
            <div className="text-7xl">🏃‍♂️</div>

            <h3 className="mt-6 text-2xl font-extrabold text-blue-900">
              RUN TOGETHER
            </h3>

            <p className="mt-3 text-lg text-gray-700">
              Stay Healthy. Stay Active. Make Every Step Count.
            </p>
          </div>

        </div>
      </section>

      {/* Categories - Loaded from Neon Database */}
      <section id="categories" className="bg-gray-50 px-6 py-20">
        <div className="mx-auto max-w-7xl">

          <div className="mb-12 text-center">
            <p className="font-bold uppercase tracking-widest text-orange-500">
              Find Your Challenge
            </p>

            <h2 className="mt-3 text-3xl font-extrabold md:text-4xl">
              Race Categories
            </h2>

            <p className="mt-4 text-gray-600">
              Select your category and get ready to run!
            </p>
          </div>

          <RaceCategories />

        </div>
      </section>

      {/* Venue Section */}
      <section id="venue" className="px-6 py-20">
        <div className="mx-auto max-w-5xl text-center">

          <p className="font-bold uppercase tracking-widest text-orange-500">
            Event Venue
          </p>

          <h2 className="mt-3 text-3xl font-extrabold md:text-4xl">
            Join Us at Satchiyapuram
          </h2>

          <div className="mt-8 rounded-3xl border bg-white p-8 shadow-sm">

            <div className="text-5xl">📍</div>

            <h3 className="mt-4 text-xl font-bold">
              SCMS Girls Higher Secondary School
            </h3>

            <p className="mt-2 text-gray-600">
              Satchiyapuram, Sivakasi
            </p>

            <div className="mt-6 flex flex-wrap justify-center gap-4 text-sm font-semibold">

              <span className="rounded-full bg-blue-50 px-5 py-3 text-blue-800">
                09 January 2027
              </span>

              <span className="rounded-full bg-orange-50 px-5 py-3 text-orange-700">
                Reporting: 5:30 AM
              </span>

            </div>
          </div>

        </div>
      </section>

      {/* Registration Call to Action */}
      <section className="bg-blue-950 px-6 py-16 text-center text-white">

        <h2 className="text-3xl font-extrabold md:text-4xl">
          Are You Ready to Run?
        </h2>

        <p className="mt-4 text-blue-200">
          Be a part of Sivakasi Marathon 2027!
        </p>

        <a
          href="/register"
          className="mt-8 inline-block rounded-full bg-orange-500 px-10 py-4 font-extrabold text-white hover:bg-orange-600"
        >
          REGISTER NOW →
        </a>

      </section>

      {/* Footer */}
      <footer className="bg-gray-950 px-6 py-10 text-center text-gray-300">

        <h3 className="text-xl font-bold text-white">
          SIVAKASI MARATHON 2027
        </h3>

        <p className="mt-3 text-sm">
          Organised by YMCA, Sivakasi & CSI St. Peter's Church, Sivakasi
        </p>

        {/* Administration Links */}
        <div className="mt-6 flex flex-wrap justify-center gap-6 text-sm">

          <a
            href="/admin/dashboard"
            className="hover:text-orange-400"
          >
            Main Admin Dashboard
          </a>

          <a
            href="/school-admin/upload"
            className="hover:text-orange-400"
          >
            School Admin - Upload
          </a>

          <a
            href="/school-admin/students"
            className="hover:text-orange-400"
          >
            Registered Students
          </a>

          <a
            href="/school-admin/manage-schools"
            className="hover:text-orange-400"
          >
            School Management
          </a>

        </div>

        <p className="mt-5 text-xs text-gray-500">
          © 2027 Sivakasi Marathon. All Rights Reserved.
        </p>

      </footer>

    </main>
  );
}
