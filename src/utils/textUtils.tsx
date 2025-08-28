import React from 'react';

// Utility function to detect and format links in text
export const formatTextWithLinks = (text: string): React.ReactNode => {
  if (!text) return null;

  // Regular expression to detect URLs
  const urlRegex = /(https?:\/\/[^\s]+)/g;
  const parts = text.split(urlRegex);
  let linkCounter = 0;

  return parts.map((part, index) => {
    if (urlRegex.test(part)) {
      linkCounter++;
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
          Link {linkCounter}
        </a>
      );
    }
    return part;
  });
};