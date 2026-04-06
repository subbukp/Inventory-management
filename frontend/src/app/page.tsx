'use client';

import React from 'react';
import Link from 'next/link';
import { 
  Package, 
  BarChart3, 
  Shield, 
  Users, 
  Zap, 
  CheckCircle,
  ArrowRight,
  Boxes,
  ClipboardList,
  TrendingUp
} from 'lucide-react';

export default function LandingPage() {
  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-900 via-indigo-950 to-slate-900 overflow-hidden">
      {/* Animated Background Elements */}
      <div className="absolute inset-0 overflow-hidden pointer-events-none">
        <div className="absolute top-1/4 -left-20 w-96 h-96 bg-indigo-500/20 rounded-full blur-3xl animate-pulse"></div>
        <div className="absolute bottom-1/4 -right-20 w-96 h-96 bg-purple-500/20 rounded-full blur-3xl animate-pulse delay-1000"></div>
        <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[800px] h-[800px] bg-blue-500/10 rounded-full blur-3xl"></div>
      </div>

      {/* Navigation */}
      <nav className="relative z-10 px-6 py-4 lg:px-12">
        <div className="max-w-7xl mx-auto flex items-center justify-between">
          <div className="flex items-center space-x-3">
            <div className="w-10 h-10 bg-gradient-to-br from-indigo-500 to-purple-600 rounded-xl flex items-center justify-center shadow-lg shadow-indigo-500/30">
              <Package className="h-6 w-6 text-white" />
            </div>
            <span className="text-2xl font-bold text-white">Qinventory</span>
          </div>
          
          <Link 
            href="/login"
            className="px-6 py-2.5 bg-gradient-to-r from-indigo-500 to-purple-600 text-white font-semibold rounded-xl shadow-lg shadow-indigo-500/30 hover:shadow-xl hover:shadow-indigo-500/40 hover:scale-105 transition-all duration-300"
          >
            Sign In
          </Link>
        </div>
      </nav>

      {/* Hero Section */}
      <section className="relative z-10 px-6 pt-16 pb-24 lg:px-12 lg:pt-24">
        <div className="max-w-7xl mx-auto">
          <div className="grid lg:grid-cols-2 gap-12 items-center">
            {/* Left Content */}
            <div className="text-center lg:text-left">
              <div className="inline-flex items-center px-4 py-2 bg-indigo-500/20 rounded-full border border-indigo-500/30 mb-6">
                <Zap className="h-4 w-4 text-indigo-400 mr-2" />
                <span className="text-sm text-indigo-300 font-medium">Modern Inventory Management</span>
              </div>
              
              <h1 className="text-4xl lg:text-6xl font-bold text-white leading-tight mb-6">
                Manage Your
                <span className="block bg-gradient-to-r from-indigo-400 via-purple-400 to-pink-400 bg-clip-text text-transparent">
                  Inventory Smarter
                </span>
              </h1>
              
              <p className="text-lg lg:text-xl text-slate-400 mb-8 max-w-xl mx-auto lg:mx-0">
                Track, assign, and manage your organization&apos;s assets with ease. 
                Real-time insights, seamless assignments, and complete audit trails.
              </p>
              
              <div className="flex flex-col sm:flex-row items-center justify-center lg:justify-start space-y-4 sm:space-y-0 sm:space-x-4">
                <Link 
                  href="/login"
                  className="group flex items-center px-8 py-4 bg-gradient-to-r from-indigo-500 to-purple-600 text-white font-semibold rounded-xl shadow-lg shadow-indigo-500/30 hover:shadow-xl hover:shadow-indigo-500/40 hover:scale-105 transition-all duration-300"
                >
                  Start Managing
                  <ArrowRight className="ml-2 h-5 w-5 group-hover:translate-x-1 transition-transform" />
                </Link>
                <Link 
                  href="#features"
                  className="flex items-center px-8 py-4 border border-slate-600 text-slate-300 font-semibold rounded-xl hover:bg-slate-800/50 hover:border-slate-500 transition-all duration-300"
                >
                  Learn More
                </Link>
              </div>
              
              {/* Stats */}
              <div className="grid grid-cols-3 gap-6 mt-12 pt-8 border-t border-slate-700/50">
                <div className="text-center lg:text-left">
                  <div className="text-3xl font-bold text-white">100%</div>
                  <div className="text-sm text-slate-400">Secure</div>
                </div>
                <div className="text-center lg:text-left">
                  <div className="text-3xl font-bold text-white">24/7</div>
                  <div className="text-sm text-slate-400">Available</div>
                </div>
                <div className="text-center lg:text-left">
                  <div className="text-3xl font-bold text-white">∞</div>
                  <div className="text-sm text-slate-400">Scalable</div>
                </div>
              </div>
            </div>
            
            {/* Right Content - Dashboard Preview */}
            <div className="relative hidden lg:block">
              <div className="relative bg-gradient-to-br from-slate-800/80 to-slate-900/80 rounded-2xl border border-slate-700/50 p-6 shadow-2xl backdrop-blur-sm">
                {/* Mock Dashboard Header */}
                <div className="flex items-center justify-between mb-6">
                  <div className="flex items-center space-x-2">
                    <div className="w-3 h-3 rounded-full bg-red-500"></div>
                    <div className="w-3 h-3 rounded-full bg-yellow-500"></div>
                    <div className="w-3 h-3 rounded-full bg-green-500"></div>
                  </div>
                  <div className="text-sm text-slate-500">Dashboard</div>
                </div>
                
                {/* Mock Stats Cards */}
                <div className="grid grid-cols-3 gap-4 mb-6">
                  <div className="bg-slate-700/50 rounded-xl p-4">
                    <div className="w-8 h-8 bg-blue-500/20 rounded-lg flex items-center justify-center mb-2">
                      <Boxes className="h-4 w-4 text-blue-400" />
                    </div>
                    <div className="text-2xl font-bold text-white">1,247</div>
                    <div className="text-xs text-slate-400">Total Items</div>
                  </div>
                  <div className="bg-slate-700/50 rounded-xl p-4">
                    <div className="w-8 h-8 bg-green-500/20 rounded-lg flex items-center justify-center mb-2">
                      <CheckCircle className="h-4 w-4 text-green-400" />
                    </div>
                    <div className="text-2xl font-bold text-white">892</div>
                    <div className="text-xs text-slate-400">Available</div>
                  </div>
                  <div className="bg-slate-700/50 rounded-xl p-4">
                    <div className="w-8 h-8 bg-purple-500/20 rounded-lg flex items-center justify-center mb-2">
                      <Users className="h-4 w-4 text-purple-400" />
                    </div>
                    <div className="text-2xl font-bold text-white">355</div>
                    <div className="text-xs text-slate-400">Assigned</div>
                  </div>
                </div>
                
                {/* Mock Chart */}
                <div className="bg-slate-700/30 rounded-xl p-4">
                  <div className="flex items-center justify-between mb-4">
                    <span className="text-sm font-medium text-slate-300">Inventory Trend</span>
                    <TrendingUp className="h-4 w-4 text-green-400" />
                  </div>
                  <div className="flex items-end space-x-2 h-24">
                    {[40, 65, 45, 80, 55, 90, 70, 85, 60, 95, 75, 88].map((height, i) => (
                      <div 
                        key={i} 
                        className="flex-1 bg-gradient-to-t from-indigo-500 to-purple-500 rounded-t opacity-80"
                        style={{ height: `${height}%` }}
                      ></div>
                    ))}
                  </div>
                </div>
              </div>
              
              {/* Floating Elements */}
              <div className="absolute -top-4 -right-4 bg-green-500 text-white px-4 py-2 rounded-lg shadow-lg shadow-green-500/30 text-sm font-medium animate-bounce">
                +12 Items Added Today
              </div>
              <div className="absolute -bottom-4 -left-4 bg-indigo-500 text-white px-4 py-2 rounded-lg shadow-lg shadow-indigo-500/30 text-sm font-medium">
                Real-time Updates
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Features Section */}
      <section id="features" className="relative z-10 px-6 py-24 lg:px-12 bg-slate-900/50">
        <div className="max-w-7xl mx-auto">
          <div className="text-center mb-16">
            <h2 className="text-3xl lg:text-4xl font-bold text-white mb-4">
              Everything You Need
            </h2>
            <p className="text-lg text-slate-400 max-w-2xl mx-auto">
              Powerful features to streamline your inventory management workflow
            </p>
          </div>
          
          <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-8">
            {[
              {
                icon: Package,
                title: 'Asset Tracking',
                description: 'Track every item with unique serial numbers, categories, and detailed specifications.',
                color: 'from-blue-500 to-cyan-500'
              },
              {
                icon: Users,
                title: 'Assignment Management',
                description: 'Easily assign and track equipment to employees with full history.',
                color: 'from-purple-500 to-pink-500'
              },
              {
                icon: BarChart3,
                title: 'Real-time Analytics',
                description: 'Get insights into your inventory with comprehensive dashboards and reports.',
                color: 'from-orange-500 to-red-500'
              },
              {
                icon: Shield,
                title: 'Role-based Access',
                description: 'Control who can view, edit, or manage inventory with granular permissions.',
                color: 'from-green-500 to-emerald-500'
              },
              {
                icon: ClipboardList,
                title: 'Audit Trails',
                description: 'Complete history of all changes, assignments, and actions for compliance.',
                color: 'from-indigo-500 to-purple-500'
              },
              {
                icon: Zap,
                title: 'Fast & Responsive',
                description: 'Modern interface that works seamlessly on desktop and mobile devices.',
                color: 'from-yellow-500 to-orange-500'
              },
            ].map((feature, index) => (
              <div 
                key={index}
                className="group p-6 bg-slate-800/50 rounded-2xl border border-slate-700/50 hover:border-slate-600 hover:bg-slate-800/80 transition-all duration-300"
              >
                <div className={`w-12 h-12 bg-gradient-to-br ${feature.color} rounded-xl flex items-center justify-center mb-4 group-hover:scale-110 transition-transform duration-300`}>
                  <feature.icon className="h-6 w-6 text-white" />
                </div>
                <h3 className="text-xl font-semibold text-white mb-2">{feature.title}</h3>
                <p className="text-slate-400">{feature.description}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* CTA Section */}
      <section className="relative z-10 px-6 py-24 lg:px-12">
        <div className="max-w-4xl mx-auto text-center">
          <div className="bg-gradient-to-r from-indigo-600/20 to-purple-600/20 rounded-3xl border border-indigo-500/30 p-12">
            <h2 className="text-3xl lg:text-4xl font-bold text-white mb-4">
              Ready to Get Started?
            </h2>
            <p className="text-lg text-slate-400 mb-8 max-w-2xl mx-auto">
              Sign in to start managing your inventory efficiently. 
              Track assets, manage assignments, and gain valuable insights.
            </p>
            <Link 
              href="/login"
              className="inline-flex items-center px-8 py-4 bg-gradient-to-r from-indigo-500 to-purple-600 text-white font-semibold rounded-xl shadow-lg shadow-indigo-500/30 hover:shadow-xl hover:shadow-indigo-500/40 hover:scale-105 transition-all duration-300"
            >
              Sign In Now
              <ArrowRight className="ml-2 h-5 w-5" />
            </Link>
          </div>
        </div>
      </section>

      {/* Footer */}
      <footer className="relative z-10 px-6 py-8 lg:px-12 border-t border-slate-800">
        <div className="max-w-7xl mx-auto flex flex-col md:flex-row items-center justify-between">
          <div className="flex items-center space-x-3 mb-4 md:mb-0">
            <div className="w-8 h-8 bg-gradient-to-br from-indigo-500 to-purple-600 rounded-lg flex items-center justify-center">
              <Package className="h-4 w-4 text-white" />
            </div>
            <span className="text-lg font-semibold text-white">Qinventory</span>
          </div>
          <div className="text-slate-500 text-sm">
            © {new Date().getFullYear()} Qinventory. All rights reserved.
          </div>
        </div>
      </footer>
    </div>
  );
}
