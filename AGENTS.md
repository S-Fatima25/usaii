# Benefits Navigator

USAII Global AI Hackathon 2026 · Challenge Brief 4 · Undergraduate Track
Direction A: Benefits Navigator | Target Region: East Africa
Build window: June 14–21, 2026 | Teams: 2–5 students

## Project Summary

Relief Radar is an AI-powered food relief signal monitor and chatbot that helps individuals, families, and community case managers across East Africa discover social support programs they might be eligible for.

Not only, the project ingests food relief programs from the internet, it also scrapes the social media for the posts requesting such relief and ranks them based on urgency.

Users are guided through a structured conversational intake; the system then matches their profile
against a live database of programs sourced from social media, government portals, NGO sites, and
RSS feeds.

Guiding principle: turn confusion into clarity in one clear next step.

## High-level architecture overview

User level is going to be a mobile-first application with support of SMS and WhatsApp.
This is where the user answers a list of predefined questions that define the eligibility for every program.

The service will analyze the user's response and will suggest the programs for which the user may be eligible. Think efficiently, do not overcomplicate the architecture.

These programs are not hardcoded, they are ingested from the social media like NGO websites, Instagram, X/Twitter, Reddit, Facebook from the posts based on a list of defined keywords related to food relief. Then LLM will detect whether the post contains program information and if needed will refer and crawl the websites. Think about how will these programs be deduplicated efficiently. For crawling, one might use AI agentic workflows.