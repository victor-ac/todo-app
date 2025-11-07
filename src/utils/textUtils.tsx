import React from 'react';
import { ExternalLink, FileText, Github, Globe, Video, Image, File, Code, BookOpen, FileSpreadsheet, Presentation, Slack, TicketCheck } from 'lucide-react';

// Function to get appropriate icon based on URL
export const getLinkIcon = (url: string) => {
  const urlLower = url.toLowerCase();

  // LinkedIn Atlassian (JIRA and Wiki)
  if (urlLower.includes('linkedin.atlassian.net/browse')) {
    return TicketCheck; // JIRA ticket
  }
  if (urlLower.includes('linkedin.atlassian.net/wiki')) {
    return BookOpen; // Wiki
  }

  // Google Office Suite
  if (urlLower.includes('docs.google.com/document')) {
    return FileText; // Google Docs
  }
  if (urlLower.includes('docs.google.com/spreadsheets')) {
    return FileSpreadsheet; // Google Sheets
  }
  if (urlLower.includes('docs.google.com/presentation')) {
    return Presentation; // Google Slides
  }

  // GitHub links
  if (urlLower.includes('github.com')) {
    return Github;
  }

  // Slack links
  if (urlLower.includes('slack.com') || urlLower.includes('.slack.com')) {
    return Slack;
  }

  // Documentation sites
  if (urlLower.includes('docs.') || urlLower.includes('/docs') ||
      urlLower.includes('documentation') || urlLower.includes('readme')) {
    return BookOpen;
  }

  // Video files/platforms
  if (urlLower.includes('youtube.com') || urlLower.includes('youtu.be') ||
      urlLower.includes('vimeo.com') || urlLower.match(/\.(mp4|avi|mov|wmv|flv|webm)$/)) {
    return Video;
  }

  // Image files
  if (urlLower.match(/\.(jpg|jpeg|png|gif|svg|webp|bmp|ico)$/)) {
    return Image;
  }

  // Code/text files
  if (urlLower.match(/\.(js|jsx|ts|tsx|py|java|cpp|c|html|css|json|xml|yml|yaml|md|txt)$/)) {
    return Code;
  }

  // PDF or document files (including Office formats)
  if (urlLower.match(/\.(pdf|doc|docx|xls|xlsx|ppt|pptx)$/)) {
    // More specific icons for Office files
    if (urlLower.match(/\.(xls|xlsx)$/)) {
      return FileSpreadsheet;
    }
    if (urlLower.match(/\.(ppt|pptx)$/)) {
      return Presentation;
    }
    return FileText; // PDF, DOC, DOCX
  }

  // Generic file
  if (urlLower.match(/\.\w+$/)) {
    return File;
  }

  // Default web link
  return Globe;
};

// Function to get meaningful name based on URL
const getLinkName = (url: string, linkCounter: number) => {
  const urlLower = url.toLowerCase();

  // LinkedIn Atlassian JIRA - extract ticket ID from URL
  if (urlLower.includes('linkedin.atlassian.net/browse/')) {
    const match = url.match(/\/browse\/([A-Z]+-\d+)/i);
    if (match && match[1]) {
      return match[1].toUpperCase();
    }
    return 'JIRA';
  }

  // LinkedIn Atlassian Wiki
  if (urlLower.includes('linkedin.atlassian.net/wiki')) {
    return 'Wiki';
  }

  // Google Office Suite
  if (urlLower.includes('docs.google.com/document')) {
    return 'Docs';
  }
  if (urlLower.includes('docs.google.com/spreadsheets')) {
    return 'Sheets';
  }
  if (urlLower.includes('docs.google.com/presentation')) {
    return 'Slides';
  }

  // GitHub links
  if (urlLower.includes('github.com')) {
    return 'GitHub';
  }

  // Slack links
  if (urlLower.includes('slack.com') || urlLower.includes('.slack.com')) {
    return 'Slack';
  }

  // Documentation sites
  if (urlLower.includes('docs.') || urlLower.includes('/docs') ||
      urlLower.includes('documentation') || urlLower.includes('readme')) {
    return 'Docs';
  }

  // Video files/platforms
  if (urlLower.includes('youtube.com') || urlLower.includes('youtu.be')) {
    return 'YouTube';
  }
  if (urlLower.includes('vimeo.com')) {
    return 'Vimeo';
  }
  if (urlLower.match(/\.(mp4|avi|mov|wmv|flv|webm)$/)) {
    return 'Video';
  }

  // Image files
  if (urlLower.match(/\.(jpg|jpeg|png|gif|svg|webp|bmp|ico)$/)) {
    return 'Image';
  }

  // Code/text files
  if (urlLower.match(/\.(js|jsx|ts|tsx)$/)) {
    return 'Code';
  }
  if (urlLower.match(/\.(py|java|cpp|c)$/)) {
    return 'Code';
  }
  if (urlLower.match(/\.(html|css|json|xml|yml|yaml)$/)) {
    return 'Code';
  }
  if (urlLower.match(/\.md$/)) {
    return 'Markdown';
  }
  if (urlLower.match(/\.txt$/)) {
    return 'Text';
  }

  // PDF or document files
  if (urlLower.match(/\.pdf$/)) {
    return 'PDF';
  }
  if (urlLower.match(/\.(doc|docx)$/)) {
    return 'Document';
  }
  if (urlLower.match(/\.(xls|xlsx)$/)) {
    return 'Spreadsheet';
  }
  if (urlLower.match(/\.(ppt|pptx)$/)) {
    return 'Presentation';
  }

  // Generic file
  if (urlLower.match(/\.\w+$/)) {
    return 'File';
  }

  // Default web link
  return 'Web';
};

// Function to get the primary content type icon from references
export const getPrimaryNotesIcon = (text: string) => {
  if (!text) return FileText;

  const urlRegex = /(https?:\/\/[^\s]+)/g;
  const urls = text.match(urlRegex);

  if (!urls || urls.length === 0) {
    return FileText; // Default for text-only references
  }

  // Return icon for the first link found
  return getLinkIcon(urls[0]);
};

// Utility function to detect and format links in text
export const formatTextWithLinks = (text: string): React.ReactNode => {
  if (!text) return null;

  // Regular expression to detect URLs
  const urlRegex = /(https?:\/\/[^\s]+)/g;
  const parts = text.split(urlRegex);

  // First pass: collect all URLs and count types
  const urls: string[] = [];
  parts.forEach(part => {
    if (urlRegex.test(part)) {
      urls.push(part);
    }
  });

  // Count occurrences of each link type
  const typeCounts: { [key: string]: number } = {};
  urls.forEach(url => {
    const linkName = getLinkName(url, 0); // Get base name without counter
    typeCounts[linkName] = (typeCounts[linkName] || 0) + 1;
  });

  // Second pass: generate formatted links with numbering if needed
  const typeCounters: { [key: string]: number } = {};
  let linkIndex = 0;

  return parts.map((part, index) => {
    if (urlRegex.test(part)) {
      const baseName = getLinkName(part, 0);
      typeCounters[baseName] = (typeCounters[baseName] || 0) + 1;

      // Add numbering only if there are multiple links of the same type
      const displayName = typeCounts[baseName] > 1
        ? `${baseName} ${typeCounters[baseName]}`
        : baseName;

      linkIndex++;

      return (
        <a
          key={index}
          href={part}
          target="_blank"
          rel="noopener noreferrer"
          className="text-blue-600 hover:text-blue-800 underline"
          onClick={(e) => e.stopPropagation()}
          title={part} // Show full URL on hover
        >
          {displayName}
        </a>
      );
    }
    return part;
  });
};

// Utility function to extract individual URLs with their display names
export const parseUrlsWithNames = (text: string): Array<{ url: string; displayName: string; icon: any }> => {
  if (!text) return [];

  const urlRegex = /(https?:\/\/[^\s]+)/g;
  const urls = text.match(urlRegex);

  if (!urls || urls.length === 0) {
    return [];
  }

  // Count occurrences of each link type
  const typeCounts: { [key: string]: number } = {};
  urls.forEach(url => {
    const linkName = getLinkName(url, 0);
    typeCounts[linkName] = (typeCounts[linkName] || 0) + 1;
  });

  // Generate formatted links with numbering if needed
  const typeCounters: { [key: string]: number } = {};

  return urls.map(url => {
    const baseName = getLinkName(url, 0);
    typeCounters[baseName] = (typeCounters[baseName] || 0) + 1;

    // Add numbering only if there are multiple links of the same type
    const displayName = typeCounts[baseName] > 1
      ? `${baseName} ${typeCounters[baseName]}`
      : baseName;

    return {
      url,
      displayName,
      icon: getLinkIcon(url)
    };
  });
};