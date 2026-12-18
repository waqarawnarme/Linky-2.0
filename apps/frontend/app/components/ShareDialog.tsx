'use client';

import { CheckIcon, CopyIcon } from '@radix-ui/react-icons';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  Button,
  Tabs,
  TabsContent,
  TabsList,
  TabsTrigger,
  toast,
} from '@trylinky/ui';
import { useRef, useState } from 'react';
import QRCode from 'react-qr-code';

function triggerDownload(href: string, filename: string) {
  const link = document.createElement('a');
  link.href = href;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  link.remove();
}

/** Serializes the rendered QR code with a white border so it scans when printed. */
function getQrSvgMarkup(svg: SVGSVGElement, size: number) {
  const clone = svg.cloneNode(true) as SVGSVGElement;
  const padding = Math.round(size * 0.08);
  const inner = size - padding * 2;
  clone.setAttribute('width', String(inner));
  clone.setAttribute('height', String(inner));
  clone.setAttribute('x', String(padding));
  clone.setAttribute('y', String(padding));
  const markup = new XMLSerializer().serializeToString(clone);
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${size}" height="${size}" viewBox="0 0 ${size} ${size}"><rect width="100%" height="100%" fill="#ffffff"/>${markup}</svg>`;
}

function qrFilename(url: string, extension: string) {
  try {
    const { hostname, pathname } = new URL(url);
    const name = `${hostname}${pathname}`.replace(/[^a-z0-9]+/gi, '-');
    return `${name.replace(/^-|-$/g, '') || 'page'}-qr.${extension}`;
  } catch {
    return `page-qr.${extension}`;
  }
}

interface ShareDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

export function ShareDialog({ open, onOpenChange }: ShareDialogProps) {
  const [copied, setCopied] = useState(false);
  const [activeTab, setActiveTab] = useState('social');
  const qrRef = useRef<HTMLDivElement>(null);

  const currentUrl = typeof window !== 'undefined' ? window.location.href : '';

  const downloadQr = (format: 'svg' | 'png') => {
    const svg = qrRef.current?.querySelector('svg');
    if (!svg) return;
    const size = 1024;
    const markup = getQrSvgMarkup(svg, size);
    const svgUrl = URL.createObjectURL(
      new Blob([markup], { type: 'image/svg+xml;charset=utf-8' })
    );

    if (format === 'svg') {
      triggerDownload(svgUrl, qrFilename(currentUrl, 'svg'));
      setTimeout(() => URL.revokeObjectURL(svgUrl), 1000);
      return;
    }

    const image = new Image();
    image.onload = () => {
      const canvas = document.createElement('canvas');
      canvas.width = size;
      canvas.height = size;
      canvas.getContext('2d')?.drawImage(image, 0, 0, size, size);
      URL.revokeObjectURL(svgUrl);
      triggerDownload(
        canvas.toDataURL('image/png'),
        qrFilename(currentUrl, 'png')
      );
    };
    image.onerror = () => {
      URL.revokeObjectURL(svgUrl);
      toast({ title: 'Sorry, the QR code could not be saved' });
    };
    image.src = svgUrl;
  };

  const handleCopyToClipboard = async () => {
    try {
      await navigator.clipboard.writeText(currentUrl);
      setCopied(true);
      toast({
        title: 'Link copied to clipboard',
        description: 'You can now paste it anywhere',
      });

      // Reset copied state after 2 seconds
      setTimeout(() => {
        setCopied(false);
      }, 2000);
    } catch (err) {
      toast({
        title: 'Failed to copy',
        description: 'Please try again',
        variant: 'destructive',
      });
    }
  };

  const socialPlatforms = [
    {
      name: 'X',
      icon: '/static/default-data/icons/twitter-x.svg',
      shareUrl: `https://twitter.com/intent/tweet?url=${encodeURIComponent(currentUrl)}`,
    },
    {
      name: 'Facebook',
      icon: '/static/default-data/icons/facebook.svg',
      shareUrl: `https://www.facebook.com/sharer/sharer.php?u=${encodeURIComponent(currentUrl)}`,
    },
    {
      name: 'LinkedIn',
      icon: '/static/default-data/icons/linkedin.svg',
      shareUrl: `https://www.linkedin.com/sharing/share-offsite/?url=${encodeURIComponent(currentUrl)}`,
    },
    {
      name: 'Reddit',
      icon: '/static/default-data/icons/reddit.svg',
      shareUrl: `https://www.reddit.com/submit?url=${encodeURIComponent(currentUrl)}`,
    },
    {
      name: 'WhatsApp',
      icon: '/static/default-data/icons/whatsapp.svg',
      shareUrl: `https://api.whatsapp.com/send?text=${encodeURIComponent(currentUrl)}`,
    },
  ];

  const handleSocialShare = (shareUrl: string) => {
    window.open(shareUrl, '_blank', 'noopener,noreferrer,width=600,height=600');
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            Share this page
          </DialogTitle>
        </DialogHeader>

        <div className="flex items-center space-x-2 mb-4">
          <div className="grid flex-1 gap-2">
            <div className="flex items-center border rounded-md px-3 py-2 bg-muted">
              <span className="text-sm text-muted-foreground truncate flex-1">
                {currentUrl}
              </span>
            </div>
          </div>
          <Button
            variant="outline"
            size="icon"
            onClick={handleCopyToClipboard}
            className="shrink-0"
          >
            {copied ? (
              <CheckIcon className="h-4 w-4" />
            ) : (
              <CopyIcon className="h-4 w-4" />
            )}
          </Button>
        </div>

        <Tabs
          defaultValue="social"
          value={activeTab}
          onValueChange={setActiveTab}
        >
          <TabsList className="grid w-full grid-cols-2">
            <TabsTrigger value="social">Social Media</TabsTrigger>
            <TabsTrigger value="qrcode">QR Code</TabsTrigger>
          </TabsList>

          <TabsContent value="social" className="mt-4">
            <div className="grid grid-cols-5 gap-4">
              {socialPlatforms.map((platform) => (
                <button
                  key={platform.name}
                  onClick={() => handleSocialShare(platform.shareUrl)}
                  className="flex flex-col items-center justify-center gap-2 p-2 rounded-md hover:bg-muted transition-colors"
                >
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={platform.icon}
                    alt={platform.name}
                    className="w-8 h-8"
                  />
                  <span className="text-xs text-center">{platform.name}</span>
                </button>
              ))}
            </div>
          </TabsContent>

          <TabsContent
            value="qrcode"
            className="mt-4 flex flex-col items-center justify-center"
          >
            <div className="bg-white p-4 rounded-md" ref={qrRef}>
              <QRCode value={currentUrl} size={200} />
            </div>
            <p className="text-sm text-muted-foreground mt-4 text-center">
              Scan this QR code to open this page on another device
            </p>
            <div className="mt-4 flex gap-2">
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => downloadQr('png')}
              >
                Download PNG
              </Button>
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => downloadQr('svg')}
              >
                Download SVG
              </Button>
            </div>
          </TabsContent>
        </Tabs>
      </DialogContent>
    </Dialog>
  );
}
