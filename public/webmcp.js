/**
 * WebMCP read-only tools for driver.haruuride.com.
 *
 * Exposes public driver-portal information (features, workflow, support) to
 * browser-integrated AI agents. No sign-in, trip or account actions are
 * exposed; registration is feature-detected and supports both the current
 * window.toolManager draft and the earlier document.modelContext API.
 */
(function () {
  var OVERVIEW = {
    name: 'Haruu Ride Driver Portal',
    url: 'https://driver.haruuride.com/',
    summary:
      'Web portal for Haruu Ride drivers in Lagos: sign in or create a driver account, go online, see nearby ride requests, accept and progress trips, review trip history and manage your driver profile.',
    features: [
      'Go online when you want — no shift pressure and no penalties for going offline.',
      'See nearby ride requests with clear fares and trip details as they are posted.',
      'Accept standard single rides or pool requests and see the seat summary before accepting.',
      'Clear trip stages: accepted → arrived → in progress → completed.',
      'Trip history and driver profile management.',
    ],
    requirements: 'Modern web browser with JavaScript and geolocation permission.',
    support: {
      email: 'support@haruuride.ng',
      phone: '0700 427 8843',
      whatsapp: '+234 809 000 4278',
      company: 'Haruu Ride Technologies Ltd, 14B Admiralty Way, Lekki Phase 1, Lagos, Nigeria',
    },
  };

  function register(name, description, inputSchema, outputSchema, execute) {
    try {
      var manager = typeof window !== 'undefined' ? window.toolManager : null;
      if (manager && typeof manager.registerTool === 'function') {
        manager.registerTool({
          name: name,
          naturalLanguageProperties: {
            title: name,
            description: description,
            inputSchema: inputSchema,
            outputSchema: outputSchema,
            annotations: { effectHint: 'none', outputTrustHint: 'trusted' },
          },
          execute: execute,
        });
        return;
      }
      var legacy = typeof document !== 'undefined' ? document.modelContext : null;
      if (legacy && typeof legacy.registerTool === 'function') {
        legacy.registerTool({
          name: name,
          description: description,
          inputSchema: inputSchema,
          outputSchema: outputSchema,
          execute: execute,
        });
      }
    } catch (error) {
      if (typeof console !== 'undefined') console.debug('WebMCP tool registration skipped:', name, error);
    }
  }

  register(
    'get_driver_portal_overview',
    'Returns public information about the Haruu Ride driver portal: what drivers can do, trip stages, requirements, the sign-in URL and support contacts. Read-only; does not sign in or change any trip or account.',
    { type: 'object', properties: {}, additionalProperties: false },
    {
      type: 'object',
      properties: {
        name: { type: 'string' },
        url: { type: 'string' },
        summary: { type: 'string' },
        features: { type: 'array', items: { type: 'string' } },
        requirements: { type: 'string' },
        support: { type: 'object' },
      },
    },
    function () {
      return OVERVIEW;
    }
  );
})();
